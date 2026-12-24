import { AuthenticationContext, SessionService } from '@nestjs/authentication';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EmailsService, toEmailRecipient } from '../emails/emails.service.js';
import { InjectDataSource } from '@nestjs/typeorm';
import { In, IsNull, Not, type DataSource, type EntityManager } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import {
  AppointmentTransfersService,
  type SuspensionTransfer,
} from '../appointments/appointment-transfers.service.js';
import { AccountLinksService } from '../authentication/account-links.service.js';
import { createStaffCodeReminderEmail } from '../mail/account-emails.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  maskEmail,
  maskStaffCode,
} from '../user-accounts/account-identifiers.js';
import {
  getFullName,
  requireEmail,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import type {
  PrivateField,
  StaffAccountChanges,
  Suspension,
} from './staff-accounts.schemas.js';

const STAFF_ROLES = [UserRole.Agent, UserRole.Administrator];
const ROLE_LABELS: Record<UserRole, string> = {
  agent: 'Agent',
  administrator: 'Administrateur',
  beneficiary: 'Bénéficiaire',
};
const REVEAL_ACTIONS: Record<PrivateField, string> = {
  email: 'Adresse e-mail consultée',
  phoneNumber: 'Numéro de téléphone consulté',
  staffCode: 'Identifiant de connexion consulté',
};
const NO_SUSPENSION = {
  substituteAccountId: null,
  suspensionReason: null,
  suspendedAt: null,
};

const normalizeForSearch = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

const toStaffAccountResponse = (account: UserAccount) => ({
  id: account.id,
  role: account.role,
  status: account.status,
  firstName: account.firstName,
  lastName: account.lastName,
  maskedEmail: maskEmail(requireEmail(account)),
  maskedStaffCode: maskStaffCode(account.staffCode ?? ''),
  agentPermissions: account.agentPermissions,
  substituteAccountId: account.substituteAccountId,
  suspensionReason: account.suspensionReason,
  suspendedAt: account.suspendedAt,
  lastSignedInAt: account.lastSignedInAt,
  createdAt: account.createdAt,
});

@Injectable()
export class StaffAccountsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly accountLinksService: AccountLinksService,
    private readonly authenticationContext: AuthenticationContext,
    private readonly sessionService: SessionService,
    private readonly emailsService: EmailsService,
    private readonly notificationsService: NotificationsService,
    private readonly appointmentTransfersService: AppointmentTransfersService,
  ) {}

  /** Tout le personnel (quelques dizaines de comptes au plus), du plus récent au plus ancien. */
  async findAll(search: string) {
    const accounts = await this.dataSource
      .getRepository(UserAccount)
      .find({ where: { role: In(STAFF_ROLES) }, order: { createdAt: 'DESC' } });
    const searchedText = normalizeForSearch(search);
    return accounts
      .filter((account) =>
        normalizeForSearch(
          `${getFullName(account)} ${ROLE_LABELS[account.role]} ${account.staffCode} ${account.email}`,
        ).includes(searchedText),
      )
      .map(toStaffAccountResponse);
  }

  /** Donnée masquée dans la liste, montrée à la demande : la consultation est inscrite au journal. */
  async revealPrivateField(accountId: string, field: PrivateField) {
    const account = await this.findStaffAccount(accountId);
    await this.activityLogService.record({
      type: ActivityType.Account,
      action: REVEAL_ACTIONS[field],
      subject: getFullName(account),
    });
    return { value: account[field] };
  }

  /** Une personne invitée dont l'adresse change reçoit une nouvelle invitation ; `isInvitationSent` est alors renseigné. */
  async update(
    accountId: string,
    { agentPermissions, ...contactDetails }: StaffAccountChanges,
  ): Promise<{ isInvitationSent: boolean | null }> {
    const { account, isEmailChanged } = await this.dataSource.transaction(
      async (manager) => {
        const existingAccount = await this.findStaffAccount(accountId, manager);
        const changes = {
          ...contactDetails,
          agentPermissions:
            existingAccount.role === UserRole.Agent ? agentPermissions : [],
        };
        await manager.update(UserAccount, { id: accountId }, changes);
        const updatedAccount = Object.assign(
          manager.create(UserAccount, existingAccount),
          changes,
        );
        const hasNewEmail = updatedAccount.email !== existingAccount.email;
        // Les liens et codes partis à l'ancienne adresse ne doivent plus rien ouvrir.
        if (hasNewEmail)
          await this.accountLinksService.cancelPendingAccess(
            accountId,
            manager,
          );
        const havePermissionsChanged =
          updatedAccount.agentPermissions.join() !==
          existingAccount.agentPermissions.join();
        const action = [
          'Compte modifié',
          hasNewEmail && 'adresse e-mail',
          havePermissionsChanged && 'permissions',
        ].filter(Boolean);
        await this.activityLogService.record(
          {
            type: ActivityType.Account,
            action:
              action.length > 1
                ? `${action[0]} : ${action.slice(1).join(' et ')}`
                : 'Compte modifié',
            subject: getFullName(updatedAccount),
          },
          manager,
        );
        return { account: updatedAccount, isEmailChanged: hasNewEmail };
      },
    );
    const mustInviteAgain =
      isEmailChanged && account.status === UserAccountStatus.Invited;
    return {
      isInvitationSent: mustInviteAgain
        ? await this.accountLinksService.trySendInvitation(account)
        : null,
    };
  }

  /** Absence temporaire d'un agent. Sur un agent déjà suspendu : change le suppléant ou le motif. */
  async suspend(
    accountId: string,
    { substituteAccountId, reason }: Suspension,
  ): Promise<SuspensionTransfer> {
    let suspendedAgentName = '';
    let transfer: SuspensionTransfer = {
      transferredAppointmentCount: 0,
      remainingAppointmentCount: 0,
    };
    await this.blockAccess(accountId, async (account, manager) => {
      const isSuspendable =
        account.status === UserAccountStatus.Active ||
        account.status === UserAccountStatus.Suspended;
      if (account.role !== UserRole.Agent || !isSuspendable)
        throw new ConflictException('Only an active agent can be suspended');
      const substitute = await manager.findOne(UserAccount, {
        where: {
          id: substituteAccountId,
          role: UserRole.Agent,
          status: UserAccountStatus.Active,
        },
        lock: { mode: 'pessimistic_write' },
      });
      if (!substitute || substitute.id === account.id)
        throw new ConflictException(
          'The substitute must be another active agent',
        );
      // Les collègues qu'il remplaçait passent au même suppléant.
      await manager.update(
        UserAccount,
        { substituteAccountId: accountId },
        { substituteAccountId },
      );
      suspendedAgentName = getFullName(account);
      transfer = await this.appointmentTransfersService.transferToSubstitute(
        accountId,
        substituteAccountId,
        manager,
      );
      return {
        changes: {
          status: UserAccountStatus.Suspended,
          substituteAccountId,
          suspensionReason: reason,
          suspendedAt: account.suspendedAt ?? new Date(),
        },
        action: `Compte suspendu (${reason}), suppléance : ${getFullName(substitute)}`,
      };
    });
    await this.notificationsService.informAgent(substituteAccountId, {
      kind: NotificationKind.Assignment,
      text: `Vous remplacez ${suspendedAgentName} pendant son absence. Rendez-vous repris : ${transfer.transferredAppointmentCount}.`,
      path: '/espace-pro/beneficiaires',
    });
    return transfer;
  }

  /** Départ définitif. Ses bénéficiaires lui restent rattachés jusqu'à ce que l'administrateur les confie à d'autres agents. */
  async deactivate(accountId: string, reason: string): Promise<void> {
    await this.blockAccess(accountId, async (account, manager) => {
      if (account.status === UserAccountStatus.Deactivated)
        throw new ConflictException('Account already deactivated');
      const replacedAgents = await manager.findBy(UserAccount, {
        substituteAccountId: accountId,
      });
      await manager.update(
        UserAccount,
        { substituteAccountId: accountId },
        { substituteAccountId: null },
      );
      await this.appointmentTransfersService.forgetReplacement(
        accountId,
        manager,
      );
      const substitutesToChoose =
        replacedAgents.length > 0
          ? ` ; suppléant à choisir pour ${replacedAgents.map(getFullName).join(', ')}`
          : '';
      return {
        changes: { status: UserAccountStatus.Deactivated, ...NO_SUSPENSION },
        action: `Départ définitif (${reason}) : compte désactivé${substitutesToChoose}`,
      };
    });
  }

  /** Une personne qui n'avait pas encore choisi son mot de passe redevient « invitée ». */
  async reactivate(accountId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const account = await this.findStaffAccount(accountId, manager);
      if (
        account.status !== UserAccountStatus.Suspended &&
        account.status !== UserAccountStatus.Deactivated
      ) {
        throw new ConflictException('Account is not blocked');
      }
      const hasPassword = await manager.existsBy(UserAccount, {
        id: accountId,
        passwordHash: Not(IsNull()),
      });
      await manager.update(
        UserAccount,
        { id: accountId },
        {
          status: hasPassword
            ? UserAccountStatus.Active
            : UserAccountStatus.Invited,
          ...NO_SUSPENSION,
        },
      );
      await this.appointmentTransfersService.returnToAgent(accountId, manager);
      await this.activityLogService.record(
        {
          type: ActivityType.Account,
          action: 'Compte réactivé',
          subject: getFullName(account),
        },
        manager,
      );
    });
  }

  async resendStaffCode(accountId: string): Promise<void> {
    const account = await this.findStaffAccount(accountId);
    if (account.status !== UserAccountStatus.Active)
      throw new ConflictException('Account is not active');
    await this.emailsService.send({
      type: 'staff-code-reminder',
      recipient: toEmailRecipient(account),
      ...createStaffCodeReminderEmail(account),
      secrets: account.staffCode ? [account.staffCode] : [],
    });
    await this.activityLogService.record({
      type: ActivityType.Account,
      action: 'Identifiant de connexion renvoyé par e-mail',
      subject: getFullName(account),
    });
  }

  /** Coupe l'accès tout de suite : sessions fermées, liens et codes en attente annulés. */
  private async blockAccess(
    accountId: string,
    decide: (
      account: UserAccount,
      manager: EntityManager,
    ) => Promise<{ changes: Partial<UserAccount>; action: string }>,
  ): Promise<void> {
    if (accountId === this.authenticationContext.requireUser().id)
      throw new ConflictException('You cannot block your own account');
    await this.dataSource.transaction(async (manager) => {
      const account = await this.findStaffAccount(accountId, manager);
      const { changes, action } = await decide(account, manager);
      await manager.update(UserAccount, { id: accountId }, changes);
      await this.accountLinksService.cancelPendingAccess(accountId, manager);
      await this.activityLogService.record(
        { type: ActivityType.Account, action, subject: getFullName(account) },
        manager,
      );
    });
    await this.sessionService.revokeAll(accountId);
  }

  /** Dans une transaction, le compte est verrouillé : deux administrateurs ne le modifient pas en même temps. */
  private async findStaffAccount(
    id: string,
    transactionManager?: EntityManager,
  ): Promise<UserAccount> {
    const account = await (
      transactionManager ?? this.dataSource.manager
    ).findOne(UserAccount, {
      where: { id, role: In(STAFF_ROLES) },
      ...(transactionManager && { lock: { mode: 'pessimistic_write' } }),
    });
    if (!account) throw new NotFoundException();
    return account;
  }
}
