import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { BeneficiariesService } from '../beneficiaries/beneficiaries.service.js';
import { createSearchPattern } from '../database/create-search-pattern.js';
import { maskEmail } from '../user-accounts/account-identifiers.js';
import type { SortedPagination } from '../validation/readers.js';
import { EmailsService } from './emails.service.js';
import { EmailStatus, SentEmail } from './sent-email.entity.js';

export type SentEmailSearch = SortedPagination & {
  status?: EmailStatus;
  type?: string;
  search: string;
};

const canBeResent = ({ status, hasHiddenSecret }: SentEmail): boolean =>
  status === EmailStatus.Failed && !hasHiddenSecret;

/** Suivi des e-mails pour l'administrateur : remis au serveur, en attente ou en échec. */
@Injectable()
export class SentEmailsService {
  private readonly logger = new Logger(SentEmailsService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly beneficiariesService: BeneficiariesService,
    private readonly emailsService: EmailsService,
  ) {}

  /** `countsByStatus` : nombres affichés sur les onglets, pour la même recherche. `types` : filtre proposé. */
  async findPage({
    status,
    type,
    search,
    order,
    page,
    pageSize,
  }: SentEmailSearch) {
    const createQuery = () => {
      const query = this.dataSource
        .getRepository(SentEmail)
        .createQueryBuilder('email')
        .where('TRUE');
      if (type) query.andWhere('email.type = :type', { type });
      if (search)
        query.andWhere(
          `unaccent(concat_ws(' ', email.recipientName, email.recipientAddress, email.subject)) ILIKE unaccent(:searchPattern)`,
          { searchPattern: createSearchPattern(search) },
        );
      return query;
    };
    const query = createQuery()
      .orderBy('email.lastAttemptAt', order)
      .addOrderBy('email.id', order)
      .offset((page - 1) * pageSize)
      .limit(pageSize);
    if (status) query.andWhere('email.status = :status', { status });
    const [sentEmails, totalCount] = await query.getManyAndCount();
    const counts = await createQuery()
      .select('email.status', 'status')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('email.status')
      .getRawMany<{ status: EmailStatus; count: number }>();
    const types = await this.dataSource
      .getRepository(SentEmail)
      .createQueryBuilder('email')
      .select('DISTINCT email.type', 'type')
      .orderBy('type')
      .getRawMany<{ type: string }>();
    return {
      sentEmails: sentEmails.map((sentEmail) => {
        const {
          recipientAddress,
          hasHiddenSecret: _hasHiddenSecret,
          ...details
        } = sentEmail;
        return {
          ...details,
          maskedAddress: maskEmail(recipientAddress),
          canBeResent: canBeResent(sentEmail),
        };
      }),
      totalCount,
      countsByStatus: Object.fromEntries(
        Object.values(EmailStatus).map((knownStatus) => [
          knownStatus,
          counts.find((count) => count.status === knownStatus)?.count ?? 0,
        ]),
      ),
      types: types.map((row) => row.type),
    };
  }

  /** Renvoie un message en échec, éventuellement à une adresse corrigée, qui l'est alors aussi sur la fiche du bénéficiaire. */
  async resend(
    id: string,
    correctedAddress: string | null,
  ): Promise<{ isSent: boolean }> {
    const sentEmailRepository = this.dataSource.getRepository(SentEmail);
    const sentEmail = await sentEmailRepository.findOne({
      where: { id },
      relations: { recipient: true },
    });
    if (!sentEmail) throw new NotFoundException();
    if (!canBeResent(sentEmail))
      throw new ConflictException(
        'Only a failed email without a code or personal link can be sent again',
      );
    const { recipientId, recipient, recipientName, subject, text } = sentEmail;
    if (correctedAddress && recipientId) {
      const { firstName, lastName, phoneNumber } =
        await this.beneficiariesService.findAccessible(recipientId);
      await this.beneficiariesService.update(recipientId, {
        firstName,
        lastName,
        phoneNumber,
        email: correctedAddress,
      });
    }
    // Sans correction, l'adresse de la fiche : elle a pu être corrigée entre-temps.
    const recipientAddress =
      correctedAddress ?? recipient?.email ?? sentEmail.recipientAddress;
    // Noté avant l'envoi : un double clic n'envoie pas deux messages.
    const { affected } = await sentEmailRepository.update(
      { id, status: EmailStatus.Failed },
      {
        status: EmailStatus.Pending,
        failureReason: null,
        recipientAddress,
        attemptCount: () => 'attempt_count + 1',
        lastAttemptAt: new Date(),
      },
    );
    if (!affected)
      throw new ConflictException('This email is already being sent');
    await this.activityLogService.record({
      type: ActivityType.Email,
      action: correctedAddress
        ? 'Adresse e-mail corrigée, message renvoyé'
        : 'E-mail renvoyé',
      subject: recipientName,
    });
    try {
      await this.emailsService.deliver(id, {
        to: recipientAddress,
        subject,
        text,
      });
      return { isSent: true };
    } catch (error) {
      this.logger.error(`Email ${id} not sent again`, error);
      return { isSent: false };
    }
  }
}
