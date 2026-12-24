import { AuthenticationContext } from '@nestjs/authentication';
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EmailsService,
  toEmailRecipient,
  type EmailRecipient,
} from '../emails/emails.service.js';
import { InjectDataSource } from '@nestjs/typeorm';
import { IsNull, type DataSource } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { BeneficiariesService } from '../beneficiaries/beneficiaries.service.js';
import type { Environment } from '../config/environment.js';
import { MessageTemplatesService } from '../message-templates/message-templates.service.js';
import {
  getFullName,
  UserAccount,
  UserAccountStatus,
} from '../user-accounts/user-account.entity.js';
import type { SortedPagination } from '../validation/readers.js';
import { Notification, NotificationKind } from './notification.entity.js';

export type WrittenNotification = {
  beneficiaryId: string;
  text: string;
  isEmailed: boolean;
};
type Information = { kind: NotificationKind; text: string; path: string };

/** Notifications des espaces en ligne. À envoyer une fois l'action enregistrée : un échec est signalé, sans l'annuler. */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly authenticationContext: AuthenticationContext,
    private readonly beneficiariesService: BeneficiariesService,
    private readonly configService: ConfigService<Environment, true>,
    private readonly emailsService: EmailsService,
    private readonly messageTemplatesService: MessageTemplatesService,
  ) {}

  async findPage(
    recipientId: string,
    { page, pageSize, order }: SortedPagination,
  ) {
    const notificationRepository = this.dataSource.getRepository(Notification);
    const [notifications, totalCount] =
      await notificationRepository.findAndCount({
        where: { recipientId },
        order: { createdAt: order, id: order },
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
    return {
      notifications,
      totalCount,
      unreadCount: await notificationRepository.countBy({
        recipientId,
        readAt: IsNull(),
      }),
    };
  }

  async markAsRead(recipientId: string, id: string): Promise<void> {
    const notificationRepository = this.dataSource.getRepository(Notification);
    if (!(await notificationRepository.existsBy({ id, recipientId })))
      throw new NotFoundException();
    await notificationRepository.update(
      { id, readAt: IsNull() },
      { readAt: new Date() },
    );
  }

  async markAllAsRead(recipientId: string): Promise<void> {
    await this.dataSource
      .getRepository(Notification)
      .update({ recipientId, readAt: IsNull() }, { readAt: new Date() });
  }

  /** Texte écrit par un agent pour une personne qu'il suit. */
  async write({
    beneficiaryId,
    text,
    isEmailed,
  }: WrittenNotification): Promise<void> {
    const beneficiary =
      await this.beneficiariesService.findAccessible(beneficiaryId);
    if (
      beneficiary.status !== UserAccountStatus.Active &&
      !(isEmailed && beneficiary.email)
    )
      throw new ConflictException(
        'This person has no online account and cannot be reached by email',
      );
    await this.informBeneficiary(beneficiary, {
      kind: NotificationKind.Information,
      text,
      path: '/espace-beneficiaire/notifications',
      isEmailed,
    });
    await this.activityLogService.record(
      {
        type: ActivityType.Email,
        action: 'Notification envoyée',
        subject: getFullName(beneficiary),
      },
      this.dataSource.manager,
    );
  }

  /** Dans son espace s'il a un compte, et par e-mail si `isEmailed`. */
  informBeneficiary(
    beneficiary: UserAccount,
    {
      isEmailed = false,
      ...information
    }: Information & { isEmailed?: boolean },
  ): Promise<void> {
    return this.reportFailure(async () => {
      const hasAccount = beneficiary.status === UserAccountStatus.Active;
      if (hasAccount) await this.save(beneficiary.id, information);
      if (!isEmailed || !beneficiary.email) return;
      await this.sendEmail(
        toEmailRecipient(beneficiary),
        information.text,
        hasAccount ? information.path : '/',
      );
    });
  }

  /** Personne sans fiche à l'agence, comme un visiteur inscrit à un atelier. */
  emailInformation(
    recipient: EmailRecipient,
    text: string,
    path: string,
  ): Promise<void> {
    return this.reportFailure(() => this.sendEmail(recipient, text, path));
  }

  /** Pendant une suspension, le suppléant est prévenu à la place de l'agent. Personne n'est prévenu de sa propre action. */
  informAgent(agentId: string, information: Information): Promise<void> {
    return this.reportFailure(async () => {
      const agent = await this.dataSource
        .getRepository(UserAccount)
        .findOneByOrFail({ id: agentId });
      const recipientId = agent.substituteAccountId ?? agentId;
      if (recipientId !== this.authenticationContext.user?.id)
        await this.save(recipientId, information);
    });
  }

  private async sendEmail(
    recipient: EmailRecipient,
    text: string,
    path: string,
  ): Promise<void> {
    const message = await this.messageTemplatesService.render('information', {
      prénom: recipient.firstName,
      information: text,
      lien: new URL(
        path,
        this.configService.get('FRONTEND_URL', { infer: true }),
      ).href,
    });
    await this.emailsService.send({
      type: 'information',
      recipient,
      ...message,
    });
  }

  private async save(
    recipientId: string,
    information: Information,
  ): Promise<void> {
    await this.dataSource
      .getRepository(Notification)
      .insert({ ...information, recipientId });
  }

  private async reportFailure(send: () => Promise<void>): Promise<void> {
    try {
      await send();
    } catch (error) {
      this.logger.error('Notification not sent', error);
    }
  }
}
