import { randomInt, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailsService, toEmailRecipient } from '../emails/emails.service.js';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  IsNull,
  LessThan,
  MoreThan,
  type DataSource,
  type EntityManager,
} from 'typeorm';
import {
  createSecretToken,
  hashSecret,
} from '../authentication/secret-token.js';
import type { Environment } from '../config/environment.js';
import { createUploadCodeEmail } from '../mail/account-emails.js';
import { SettingsService } from '../settings/settings.service.js';
import { maskEmail } from '../user-accounts/account-identifiers.js';
import { CaseFileAccessService } from './case-file-access.service.js';
import {
  CaseFileDocument,
  DocumentStatus,
  RequestedDocument,
} from './case-file-document.entity.js';
import { UploadLink } from './upload-link.entity.js';

const MINUTE_IN_MILLISECONDS = 60 * 1000;
const DAY_IN_MILLISECONDS = 24 * 60 * MINUTE_IN_MILLISECONDS;
const CODE_LIFETIME_IN_MINUTES = 10;
const ACCESS_LIFETIME_IN_MINUTES = 60;
const MAXIMUM_CODE_ATTEMPTS = 5;
const MAXIMUM_SENT_CODES = 10;
const MAXIMUM_DOCUMENTS = 20;

const inMinutes = (minuteCount: number) =>
  new Date(Date.now() + minuteCount * MINUTE_IN_MILLISECONDS);
const hashCode = (token: string, code: string) =>
  hashSecret(`${token}:${code}`);

/** Envoi de documents sans compte : lien remis par l'agent, code reçu par e-mail, puis envoi unique. */
@Injectable()
export class UploadLinksService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly accessService: CaseFileAccessService,
    private readonly configService: ConfigService<Environment, true>,
    private readonly emailsService: EmailsService,
    private readonly settingsService: SettingsService,
  ) {}

  /** L'adresse du lien n'est montrée qu'à sa création : la base n'en garde qu'une empreinte. */
  createForStaff(
    caseFileId: string,
  ): Promise<{ url: string; expiresAt: Date }> {
    return this.dataSource.transaction(async (manager) => {
      const caseFile = await this.accessService.lockOpen(caseFileId, manager);
      if (!caseFile.beneficiary.email)
        throw new ConflictException(
          'This person has no email address to receive the code',
        );
      await this.accessService.record(
        caseFile,
        "Lien d'envoi sécurisé créé",
        manager,
      );
      return this.create(caseFileId, manager);
    });
  }

  async create(
    caseFileId: string,
    manager: EntityManager,
  ): Promise<{ url: string; expiresAt: Date }> {
    const { uploadLinkLifetimeInDays } = await this.settingsService.getValue(
      'time-limits',
      manager,
    );
    const token = createSecretToken();
    const expiresAt = new Date(
      Date.now() + uploadLinkLifetimeInDays * DAY_IN_MILLISECONDS,
    );
    // Un lien expiré est gardé 30 jours, pour répondre « expiré » plutôt que « inconnu ».
    await manager.delete(UploadLink, {
      expiresAt: LessThan(new Date(Date.now() - 30 * DAY_IN_MILLISECONDS)),
    });
    await manager.insert(UploadLink, {
      tokenHash: hashSecret(token),
      caseFileId,
      expiresAt,
    });
    return {
      url: new URL(
        `/depot/${token}`,
        this.configService.get('FRONTEND_URL', { infer: true }),
      ).href,
      expiresAt,
    };
  }

  /** Tous les liens du dossier cessent de fonctionner. */
  revoke(caseFileId: string): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const caseFile = await this.accessService.lockOpen(caseFileId, manager);
      await manager.delete(UploadLink, { caseFileId, usedAt: IsNull() });
      await this.accessService.record(
        caseFile,
        "Lien d'envoi sécurisé révoqué",
        manager,
      );
    });
  }

  async check(token: string) {
    const link = await this.dataSource.getRepository(UploadLink).findOne({
      where: { tokenHash: hashSecret(token) },
      relations: { caseFile: { beneficiary: true } },
    });
    if (!link) return { status: 'unknown' as const };
    if (link.usedAt) return { status: 'used' as const };
    if (link.expiresAt <= new Date()) return { status: 'expired' as const };
    const { reference, beneficiary } = link.caseFile;
    return {
      status: 'active' as const,
      caseFileReference: reference,
      expiresAt: link.expiresAt,
      maskedEmail: beneficiary.email && maskEmail(beneficiary.email),
    };
  }

  async sendCode(token: string): Promise<void> {
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const tokenHash = hashSecret(token);
    const { affected } = await this.dataSource.getRepository(UploadLink).update(
      {
        tokenHash,
        usedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
        sentCodeCount: LessThan(MAXIMUM_SENT_CODES),
      },
      {
        sentCodeCount: () => 'sent_code_count + 1',
        codeHash: hashCode(token, code),
        codeExpiresAt: inMinutes(CODE_LIFETIME_IN_MINUTES),
        codeAttemptCount: 0,
      },
    );
    if (!affected) throw new BadRequestException('Invalid or expired link');
    const { caseFile } = await this.dataSource
      .getRepository(UploadLink)
      .findOneOrFail({
        where: { tokenHash },
        relations: { caseFile: { beneficiary: true } },
      });
    const { beneficiary } = caseFile;
    if (!beneficiary.email)
      throw new ConflictException('This person has no email address');
    await this.emailsService.send({
      type: 'upload-code',
      recipient: toEmailRecipient(beneficiary),
      ...createUploadCodeEmail(beneficiary, code, CODE_LIFETIME_IN_MINUTES),
      secrets: [code],
    });
  }

  /** Le code ne sert qu'une fois ; il donne une heure pour envoyer les documents. */
  async verifyCode(token: string, code: string) {
    const linkRepository = this.dataSource.getRepository(UploadLink);
    const tokenHash = hashSecret(token);
    // L'essai est compté avant la vérification : des essais simultanés ne contournent pas la limite.
    const { affected } = await linkRepository.increment(
      {
        tokenHash,
        usedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
        codeExpiresAt: MoreThan(new Date()),
        codeAttemptCount: LessThan(MAXIMUM_CODE_ATTEMPTS),
      },
      'codeAttemptCount',
      1,
    );
    const link = affected
      ? await linkRepository.findOneBy({ tokenHash })
      : null;
    const codeHash = hashCode(token, code);
    if (
      !link?.codeHash ||
      !timingSafeEqual(Buffer.from(link.codeHash), Buffer.from(codeHash))
    )
      throw new BadRequestException('Invalid or expired code');
    const accessToken = createSecretToken();
    const consumption = await linkRepository.update(
      { tokenHash, codeHash },
      {
        codeHash: null,
        accessTokenHash: hashSecret(accessToken),
        accessExpiresAt: inMinutes(ACCESS_LIFETIME_IN_MINUTES),
      },
    );
    if (!consumption.affected)
      throw new BadRequestException('Invalid or expired code');
    return {
      accessToken,
      requestedDocuments: await this.findAwaitedDocuments(link.caseFileId),
    };
  }

  findAccessible(accessToken: string): Promise<UploadLink | null> {
    return this.dataSource.getRepository(UploadLink).findOne({
      where: {
        accessTokenHash: hashSecret(accessToken),
        accessExpiresAt: MoreThan(new Date()),
        expiresAt: MoreThan(new Date()),
        usedAt: IsNull(),
      },
      relations: { caseFile: { beneficiary: true } },
    });
  }

  /** Compte l'envoi dans la même transaction que le document : la limite tient même avec des envois simultanés. */
  async countDocument(
    { tokenHash }: UploadLink,
    manager: EntityManager,
  ): Promise<void> {
    const { affected } = await manager.increment(
      UploadLink,
      {
        tokenHash,
        usedAt: IsNull(),
        documentCount: LessThan(MAXIMUM_DOCUMENTS),
      },
      'documentCount',
      1,
    );
    if (!affected)
      throw new ConflictException('This link can no longer receive documents');
  }

  async finish({ tokenHash }: UploadLink): Promise<void> {
    const { affected } = await this.dataSource
      .getRepository(UploadLink)
      .update(
        { tokenHash, usedAt: IsNull(), documentCount: MoreThan(0) },
        { usedAt: new Date() },
      );
    if (!affected)
      throw new ConflictException('No document has been sent with this link');
  }

  private async findAwaitedDocuments(
    caseFileId: string,
  ): Promise<{ id: string; name: string }[]> {
    const requests = await this.dataSource
      .getRepository(RequestedDocument)
      .find({
        where: { caseFileId },
        order: { requestedAt: 'ASC', id: 'ASC' },
      });
    const documents = await this.dataSource
      .getRepository(CaseFileDocument)
      .findBy({ caseFileId });
    return requests
      .filter(({ id }) =>
        documents.every(
          ({ requestedDocumentId, status }) =>
            requestedDocumentId !== id || status === DocumentStatus.Refused,
        ),
      )
      .map(({ id, name }) => ({ id, name }));
  }
}
