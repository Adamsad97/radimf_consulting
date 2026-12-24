import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import type { Environment } from '../config/environment.js';
import { MessageTemplatesService } from '../message-templates/message-templates.service.js';
import { UserAccountStatus } from '../user-accounts/user-account.entity.js';
import type { CaseFile } from './case-file.entity.js';
import { UploadLinksService } from './upload-links.service.js';

type DocumentMessage =
  | { template: 'document-request'; documentNames: string }
  | { template: 'document-refusal'; documentNames: string; reason: string };

/** E-mails sur les pièces. Le lien mène à l'espace de la personne ou, sans compte, à un envoi sécurisé. */
@Injectable()
export class DocumentEmailsService {
  private readonly logger = new Logger(DocumentEmailsService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
    private readonly mailer: Mailer,
    private readonly messageTemplatesService: MessageTemplatesService,
    private readonly uploadLinksService: UploadLinksService,
  ) {}

  /** Une personne sans e-mail est prévenue par téléphone. Un envoi en échec n'annule pas l'action de l'agent. */
  async send(
    { id, reference, beneficiary }: CaseFile,
    message: DocumentMessage,
  ): Promise<void> {
    if (!beneficiary.email) return;
    try {
      const link =
        beneficiary.status === UserAccountStatus.Active
          ? new URL(
              '/espace-beneficiaire/deposer-une-piece',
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
      await this.mailer.send({ to: beneficiary.email, ...email });
    } catch (error) {
      this.logger.error(`Email about case file ${reference} not sent`, error);
    }
  }
}
