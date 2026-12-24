import {
  PasswordHasher,
  SessionService,
  SignInService,
} from '@nestjs/authentication';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailsService, toEmailRecipient } from '../emails/emails.service.js';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  LessThan,
  MoreThan,
  type DataSource,
  type EntityManager,
} from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import type { Environment } from '../config/environment.js';
import { createStaffInvitationEmail } from '../mail/account-emails.js';
import type { MessageTemplateKey } from '../message-templates/message-template-definitions.js';
import { MessageTemplatesService } from '../message-templates/message-templates.service.js';
import {
  isStaff,
  UserAccount,
  UserAccountStatus,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';
import { AccountLink, AccountLinkPurpose } from './account-link.entity.js';
import type { SetPasswordBody } from './authentication.schemas.js';
import { createSecretToken, hashSecret } from './secret-token.js';
import { SignInChallenge } from './sign-in-challenge.entity.js';

const HOUR_IN_MILLISECONDS = 60 * 60 * 1000;
const DAY_IN_MILLISECONDS = 24 * HOUR_IN_MILLISECONDS;

const LINK_RULES: Record<
  AccountLinkPurpose,
  {
    lifetime: number;
    accountStatus: UserAccountStatus;
    frontendPath: string;
    messageTemplate: MessageTemplateKey;
  }
> = {
  [AccountLinkPurpose.Invitation]: {
    lifetime: 7 * DAY_IN_MILLISECONDS,
    accountStatus: UserAccountStatus.Invited,
    frontendPath: '/activer-compte',
    messageTemplate: 'invitation',
  },
  [AccountLinkPurpose.PasswordReset]: {
    lifetime: HOUR_IN_MILLISECONDS,
    accountStatus: UserAccountStatus.Active,
    frontendPath: '/nouveau-mot-de-passe',
    messageTemplate: 'password-reset',
  },
};

@Injectable()
export class AccountLinksService {
  private readonly logger = new Logger(AccountLinksService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
    private readonly emailsService: EmailsService,
    private readonly passwordHasher: PasswordHasher,
    private readonly sessionService: SessionService,
    private readonly signInService: SignInService,
    private readonly userAccountsService: UserAccountsService,
    private readonly activityLogService: ActivityLogService,
    private readonly messageTemplatesService: MessageTemplatesService,
  ) {}

  /** Envoie un nouveau lien : le précédent du même type n'est plus valable. */
  async sendLink(
    account: UserAccount,
    purpose: AccountLinkPurpose,
  ): Promise<void> {
    const { lifetime, frontendPath, messageTemplate } = LINK_RULES[purpose];
    const token = createSecretToken();
    const linkRepository = this.dataSource.getRepository(AccountLink);
    // Un lien expiré est gardé 30 jours, pour répondre « expiré » plutôt que « inconnu ».
    await linkRepository.delete([
      { userAccountId: account.id, purpose },
      { expiresAt: LessThan(new Date(Date.now() - 30 * DAY_IN_MILLISECONDS)) },
    ]);
    await linkRepository.insert({
      tokenHash: hashSecret(token),
      userAccountId: account.id,
      purpose,
      expiresAt: new Date(Date.now() + lifetime),
    });

    const url = new URL(
      frontendPath,
      this.configService.get('FRONTEND_URL', { infer: true }),
    );
    url.searchParams.set('jeton', token);
    const isStaffInvitation =
      purpose === AccountLinkPurpose.Invitation && isStaff(account);
    const email = isStaffInvitation
      ? createStaffInvitationEmail(account, url.href)
      : await this.messageTemplatesService.render(messageTemplate, {
          prénom: account.firstName,
          lien: url.href,
        });
    await this.emailsService.send({
      type: isStaffInvitation ? 'staff-invitation' : messageTemplate,
      recipient: toEmailRecipient(account),
      ...email,
      secrets: [
        url.href,
        ...(isStaffInvitation && account.staffCode ? [account.staffCode] : []),
      ],
    });
  }

  /** Pour un compte déjà enregistré : si l'e-mail ne part pas, l'invitation pourra être renvoyée. */
  async trySendInvitation(account: UserAccount): Promise<boolean> {
    try {
      await this.sendLink(account, AccountLinkPurpose.Invitation);
      return true;
    } catch (error) {
      this.logger.error(`Invitation not sent to account ${account.id}`, error);
      // Le lien n'est jamais arrivé : l'invitation n'est pas « en cours ».
      await this.dataSource.getRepository(AccountLink).delete({
        userAccountId: account.id,
        purpose: AccountLinkPurpose.Invitation,
      });
      return false;
    }
  }

  /** Annule les liens et les codes envoyés, quand l'accès est coupé ou que l'adresse change. */
  async cancelPendingAccess(
    userAccountId: string,
    manager: EntityManager,
  ): Promise<void> {
    await manager.delete(AccountLink, { userAccountId });
    await manager.delete(SignInChallenge, { userAccountId });
  }

  /** État d'un lien, pour afficher la bonne page avant la saisie du mot de passe. */
  async checkLink(
    token: string,
    purpose: AccountLinkPurpose,
  ): Promise<
    | { status: 'valid'; account: UserAccount }
    | { status: 'expired' | 'unknown' }
  > {
    const link = await this.dataSource.getRepository(AccountLink).findOne({
      where: { tokenHash: hashSecret(token), purpose },
      relations: { userAccount: true },
    });
    if (!link || link.userAccount.status !== LINK_RULES[purpose].accountStatus)
      return { status: 'unknown' };
    return link.expiresAt > new Date()
      ? { status: 'valid', account: link.userAccount }
      : { status: 'expired' };
  }

  /** Enregistre le mot de passe et ferme les sessions ouvertes. Une invitation connecte aussitôt la personne. */
  async setPassword({
    token,
    purpose,
    password,
  }: SetPasswordBody): Promise<void> {
    const checkedLink = await this.checkLink(token, purpose);
    if (checkedLink.status !== 'valid')
      throw new BadRequestException('Invalid or expired link');
    const { account } = checkedLink;
    const isInvitation = purpose === AccountLinkPurpose.Invitation;
    const passwordHash = await this.passwordHasher.hash(password);

    await this.dataSource.transaction(async (manager) => {
      const criteria = {
        tokenHash: hashSecret(token),
        purpose,
        expiresAt: MoreThan(new Date()),
      };
      const link = await manager.findOneBy(AccountLink, criteria);
      // De deux envois simultanés, un seul supprime le lien.
      const isLinkConsumed =
        link && (await manager.delete(AccountLink, criteria)).affected;
      const isAccountUpdated =
        isLinkConsumed &&
        (
          await manager.update(
            UserAccount,
            {
              id: link.userAccountId,
              status: LINK_RULES[purpose].accountStatus,
            },
            { passwordHash, status: UserAccountStatus.Active },
          )
        ).affected;
      if (!isAccountUpdated)
        throw new BadRequestException('Invalid or expired link');
      // Un code demandé avec l'ancien mot de passe ne doit plus ouvrir de session.
      await manager.delete(SignInChallenge, {
        userAccountId: link.userAccountId,
      });
      await this.activityLogService.record(
        {
          type: ActivityType.Account,
          action: isInvitation
            ? 'Compte activé (mot de passe choisi)'
            : 'Mot de passe modifié',
          author: account,
        },
        manager,
      );
    });

    await this.sessionService.revokeAll(account.id);
    if (isInvitation) {
      await this.signInService.signIn(account.id, { method: 'invitation' });
      await this.userAccountsService.recordSignIn(account.id);
    }
  }
}
