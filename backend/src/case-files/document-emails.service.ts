import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailsService, toEmailRecipient } from '../emails/emails.service.js';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import type { Environment } from '../config/environment.js';
import { MessageTemplatesService } from '../message-templates/message-templates.service.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { UserAccountStatus } from '../user-accounts/user-account.entity.js';
import type { CaseFile } from './case-file.entity.js';
import { UploadLinksService } from './upload-links.service.js';

const UPLOAD_PATH = '/espace-beneficiaire/deposer-une-piece';

type DocumentMessage =
  | {
      template: 'document-request' | 'document-reminder';
      documentNames: string;
    }
  | { template: 'document-refusal'; documentNames: string; reason: string };

function describeMessage(message: DocumentMessage): string {
  switch (message.template) {
    case 'document-request':
      return `Document à envoyer : ${message.documentNames}.`;
    case 'document-reminder':
      return `Rappel, document toujours attendu : ${message.documentNames}.`;
    case 'document-refusal':
      return `Document à renvoyer : ${message.documentNames} (${message.reason}).`;
  }
}

/** Messages sur les pièces, dans l'espace et par e-mail. Le lien mène à l'espace de la personne ou, sans compte, à un envoi sécurisé. */
@Injectable()
export class DocumentEmailsService {
  private readonly logger = new Logger(DocumentEmailsService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
    private readonly emailsService: EmailsService,
    private readonly messageTemplatesService: MessageTemplatesService,
    private readonly notificationsService: NotificationsService,
    private readonly uploadLinksService: UploadLinksService,
  ) {}

  /** Une personne sans e-mail est prévenue par téléphone. Un envoi en échec n'annule pas l'action de l'agent. */
  async send(
    { id, reference, beneficiary }: CaseFile,
    message: DocumentMessage,
  ): Promise<void> {
    await this.notificationsService.informBeneficiary(beneficiary, {
      kind: NotificationKind.Document,
      text: describeMessage(message),
      path: UPLOAD_PATH,
    });
    if (!beneficiary.email) return;
    try {
      const hasAccount = beneficiary.status === UserAccountStatus.Active;
      const link = hasAccount
        ? new URL(
            UPLOAD_PATH,
            this.configService.get('FRONTEND_URL', { infer: true }),
          ).href
        : (await this.uploadLinksService.create(id, this.dataSource.manager))
            .url;
      const email = await this.messageTemplatesService.render(
        message.template,
        {
          prénom: beneficiary.firstName,
          pièce: message.documentNames,
          lien: link,
          ...(message.template === 'document-refusal' && {
            motif: message.reason,
          }),
        },
      );
      await this.emailsService.send({
        type: message.template,
        recipient: toEmailRecipient(beneficiary),
        ...email,
        // Sans compte, le lien d'envoi est personnel.
        secrets: hasAccount ? [] : [link],
      });
    } catch (error) {
      this.logger.error(`Email about case file ${reference} not sent`, error);
    }
  }
}
