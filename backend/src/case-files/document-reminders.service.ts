import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { In, IsNull, Not, type DataSource } from 'typeorm';
import { getParisToday } from '../date-time/paris-time.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { getFullName } from '../user-accounts/user-account.entity.js';
import { RequestedDocument } from './case-file-document.entity.js';
import { CaseFile } from './case-file.entity.js';
import { DocumentEmailsService } from './document-emails.service.js';

/** Relance des pièces toujours attendues, une fois le délai réglé par l'administrateur écoulé. */
@Injectable()
export class DocumentRemindersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly documentEmailsService: DocumentEmailsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /** Un e-mail par dossier, quel que soit le nombre de pièces. Sans adresse, l'agent est invité à appeler. */
  async sendDueReminders(): Promise<void> {
    const requests = await this.dataSource
      .getRepository(RequestedDocument)
      .createQueryBuilder('request')
      .innerJoin('request.caseFile', 'caseFile')
      .where('request.reminderDay <= :today AND caseFile.closedAt IS NULL', {
        today: getParisToday(),
      })
      .andWhere(
        `NOT EXISTS (SELECT 1 FROM case_file_documents document
          WHERE document.requested_document_id = request.id AND document.status <> 'refused')`,
      )
      .orderBy('request.requestedAt')
      .getMany();
    for (const caseFileId of new Set(
      requests.map((request) => request.caseFileId),
    )) {
      const dueRequests = requests.filter(
        (request) => request.caseFileId === caseFileId,
      );
      // Une seule relance par demande : la date est effacée avant l'envoi.
      const { affected } = await this.dataSource
        .getRepository(RequestedDocument)
        .update(
          {
            id: In(dueRequests.map(({ id }) => id)),
            reminderDay: Not(IsNull()),
          },
          { reminderDay: null },
        );
      if (!affected) continue;
      const caseFile = await this.dataSource
        .getRepository(CaseFile)
        .findOneOrFail({
          where: { id: caseFileId },
          relations: { beneficiary: true },
        });
      const documentNames = dueRequests.map(({ name }) => name).join(', ');
      if (caseFile.beneficiary.email)
        await this.documentEmailsService.send(caseFile, {
          template: 'document-reminder',
          documentNames,
        });
      else
        await this.notificationsService.informAgent(caseFile.agentId, {
          kind: NotificationKind.Document,
          text: `À relancer par téléphone, faute d'e-mail : ${getFullName(caseFile.beneficiary)} (${documentNames}).`,
          path: `/espace-pro/dossiers/${caseFile.id}`,
        });
    }
  }
}
