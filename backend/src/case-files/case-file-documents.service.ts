import {
  ConflictException,
  Injectable,
  NotFoundException,
  type StreamableFile,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { In, IsNull, Not, type DataSource, type EntityManager } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { addDays, getParisToday } from '../date-time/paris-time.js';
import type { UploadedDocument } from '../documents/accept-document.decorator.js';
import {
  DocumentStorageService,
  type StoredDocument,
} from '../documents/document-storage.service.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { SettingsService } from '../settings/settings.service.js';
import {
  getFullName,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { CaseFileAccessService } from './case-file-access.service.js';
import { CaseFileStep } from './case-file-contents.entity.js';
import {
  CaseFileDocument,
  DocumentChannel,
  DocumentStatus,
  RequestedDocument,
} from './case-file-document.entity.js';
import { CaseFile } from './case-file.entity.js';
import { findCurrentStep } from './describe-case-file-contents.js';
import { DocumentEmailsService } from './document-emails.service.js';
import type { UploadLink } from './upload-link.entity.js';
import { UploadLinksService } from './upload-links.service.js';

/** Enregistré avec le document, dans la même transaction. */
type DocumentCompletion = (
  document: CaseFileDocument,
  manager: EntityManager,
) => Promise<void>;

/** Pièces d'un dossier : demande, réception (en ligne, par lien ou à l'agence), vérification et consultation. */
@Injectable()
export class CaseFileDocumentsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly accessService: CaseFileAccessService,
    private readonly documentEmailsService: DocumentEmailsService,
    private readonly documentStorage: DocumentStorageService,
    private readonly notificationsService: NotificationsService,
    private readonly settingsService: SettingsService,
    private readonly uploadLinksService: UploadLinksService,
  ) {}

  /** Rattachées à l'étape en cours. Un seul e-mail part, quel que soit le nombre de pièces. */
  async request(caseFileId: string, names: string[]): Promise<void> {
    const caseFile = await this.dataSource.transaction(async (manager) => {
      const lockedCaseFile = await this.accessService.lockOpen(
        caseFileId,
        manager,
      );
      const currentStep = findCurrentStep(
        await manager.find(CaseFileStep, {
          where: { caseFileId },
          order: { position: 'ASC' },
        }),
      );
      if (!currentStep)
        throw new ConflictException('Every step is already completed');
      const existingNames = (
        await manager.findBy(RequestedDocument, { stepId: currentStep.id })
      ).map(({ name }) => name.toLowerCase());
      if (names.some((name) => existingNames.includes(name.toLowerCase())))
        throw new ConflictException('Document already requested for this step');
      const reminderDay = await this.getReminderDay(manager);
      // Un par un : l'ordre de la liste reste celui choisi par l'agent.
      for (const name of names)
        await manager.save(
          manager.create(RequestedDocument, {
            caseFileId,
            stepId: currentStep.id,
            name,
            reminderDay,
            requestedAt: new Date(),
          }),
        );
      await this.record(
        lockedCaseFile,
        `Document demandé : ${names.join(', ')}`,
        manager,
      );
      return lockedCaseFile;
    });
    await this.documentEmailsService.send(caseFile, {
      template: 'document-request',
      documentNames: names.join(', '),
    });
  }

  /** Demande faite par erreur, tant que rien n'a été reçu. */
  withdrawRequest(caseFileId: string, requestId: string): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const caseFile = await this.accessService.lockOpen(caseFileId, manager);
      const request = await this.findRequest(caseFileId, requestId, manager);
      if (
        await manager.existsBy(CaseFileDocument, {
          requestedDocumentId: requestId,
        })
      )
        throw new ConflictException('A document has already been received');
      await manager.delete(RequestedDocument, { id: requestId });
      await this.record(
        caseFile,
        `Demande de document retirée : ${request.name}`,
        manager,
      );
    });
  }

  /** Original apporté en main propre : l'agent en joint la copie numérisée. */
  async receiveAtAgency(
    caseFileId: string,
    requestId: string,
    file?: UploadedDocument,
  ): Promise<void> {
    await this.storeWith(file, async (document, manager) =>
      this.addDocument(
        await this.accessService.lockOpen(caseFileId, manager),
        { document, requestId, channel: DocumentChannel.Agency },
        manager,
      ),
    );
  }

  /** Mauvais fichier joint par l'agent : possible tant que la pièce n'est pas vérifiée. L'ancien fichier est supprimé. */
  async replaceAgencyCopy(
    caseFileId: string,
    requestId: string,
    file?: UploadedDocument,
  ): Promise<void> {
    await this.storeWith(file, async (document, manager) => {
      const caseFile = await this.accessService.lockOpen(caseFileId, manager);
      const request = await this.findRequest(caseFileId, requestId, manager);
      const receivedDocument = await this.findDocumentToVerify(
        requestId,
        manager,
      );
      if (receivedDocument.channel !== DocumentChannel.Agency)
        throw new ConflictException(
          'Only a copy made at the agency can be replaced',
        );
      await manager.update(
        CaseFileDocument,
        { id: receivedDocument.id },
        document,
      );
      await this.record(caseFile, `Copie remplacée : ${request.name}`, manager);
      return receivedDocument.storageKey ? [receivedDocument.storageKey] : [];
    });
  }

  async verify(caseFileId: string, requestId: string): Promise<void> {
    const { beneficiary, name } = await this.dataSource.transaction(
      async (manager) => {
        const caseFile = await this.accessService.lockOpen(caseFileId, manager);
        const request = await this.findRequest(caseFileId, requestId, manager);
        const { id } = await this.findDocumentToVerify(requestId, manager);
        await manager.update(
          CaseFileDocument,
          { id },
          { status: DocumentStatus.Verified },
        );
        await this.record(
          caseFile,
          `Pièce vérifiée : ${request.name}`,
          manager,
        );
        return { beneficiary: caseFile.beneficiary, name: request.name };
      },
    );
    await this.notificationsService.informBeneficiary(beneficiary, {
      kind: NotificationKind.Document,
      text: `Votre document « ${name} » a été vérifié.`,
      path: '/espace-beneficiaire/documents',
    });
  }

  /** La pièce est de nouveau attendue, et sa relance repoussée. Le fichier refusé est gardé jusqu'au prochain envoi. */
  async refuse(
    caseFileId: string,
    requestId: string,
    reason: string,
  ): Promise<void> {
    const { caseFile, name } = await this.dataSource.transaction(
      async (manager) => {
        const lockedCaseFile = await this.accessService.lockOpen(
          caseFileId,
          manager,
        );
        const request = await this.findRequest(caseFileId, requestId, manager);
        const { id } = await this.findDocumentToVerify(requestId, manager);
        await manager.update(
          CaseFileDocument,
          { id },
          { status: DocumentStatus.Refused, refusalReason: reason },
        );
        await manager.update(
          RequestedDocument,
          { id: requestId },
          { reminderDay: await this.getReminderDay(manager) },
        );
        await this.record(
          lockedCaseFile,
          `Pièce refusée : ${request.name} (${reason})`,
          manager,
        );
        return { caseFile: lockedCaseFile, name: request.name };
      },
    );
    await this.documentEmailsService.send(caseFile, {
      template: 'document-refusal',
      documentNames: name,
      reason,
    });
  }

  /** Document que le bénéficiaire pourra télécharger dans son espace. */
  async provide(caseFileId: string, file?: UploadedDocument): Promise<void> {
    const { name } = await this.storeWith(file, async (document, manager) =>
      this.addDocument(
        await this.accessService.lockOpen(caseFileId, manager),
        { document, channel: DocumentChannel.ProvidedByAgency },
        manager,
      ),
    );
    const { beneficiary } = await this.findCaseFile(caseFileId);
    await this.notificationsService.informBeneficiary(beneficiary, {
      kind: NotificationKind.Document,
      text: `Nouveau document disponible : ${name}.`,
      path: '/espace-beneficiaire/documents',
      isEmailed: true,
    });
  }

  /** Remis par erreur : le document disparaît aussi de l'espace du bénéficiaire. */
  async withdrawProvidedDocument(
    caseFileId: string,
    documentId: string,
  ): Promise<void> {
    const storageKey = await this.dataSource.transaction(async (manager) => {
      const caseFile = await this.accessService.lockOpen(caseFileId, manager);
      const document = await manager.findOneBy(CaseFileDocument, {
        id: documentId,
        caseFileId,
        channel: DocumentChannel.ProvidedByAgency,
      });
      if (!document) throw new NotFoundException();
      await manager.delete(CaseFileDocument, { id: documentId });
      await this.record(
        caseFile,
        `Document retiré de l'espace du bénéficiaire : ${document.name}`,
        manager,
      );
      return document.storageKey;
    });
    if (storageKey) await this.documentStorage.delete([storageKey]);
  }

  async openForStaff(
    caseFileId: string,
    documentId: string,
  ): Promise<StreamableFile> {
    await this.accessService.findReadable(caseFileId);
    return this.openDocument({ id: documentId, caseFileId });
  }

  /** Un document envoyé ne se rouvre pas : seuls ceux remis par l'agence se téléchargent. */
  openForBeneficiary(
    beneficiaryId: string,
    documentId: string,
  ): Promise<StreamableFile> {
    return this.openDocument({
      id: documentId,
      channel: DocumentChannel.ProvidedByAgency,
      caseFile: { beneficiaryId },
    });
  }

  receiveFromBeneficiary(
    beneficiary: UserAccount,
    caseFileId: string,
    requestId: string | undefined,
    file?: UploadedDocument,
  ): Promise<void> {
    return this.receive(beneficiary, caseFileId, file, {
      requestId,
      channel: DocumentChannel.Online,
    });
  }

  receiveFromLink(
    link: UploadLink,
    requestId: string | undefined,
    file?: UploadedDocument,
  ): Promise<void> {
    return this.receive(link.caseFile.beneficiary, link.caseFileId, file, {
      requestId,
      channel: DocumentChannel.UploadLink,
      complete: (_document, manager) =>
        this.uploadLinksService.countDocument(link, manager),
    });
  }

  /** Document joint à un message : tous deux sont enregistrés ensemble, ou aucun. */
  receiveFromMessage(
    beneficiary: UserAccount,
    caseFileId: string,
    file: UploadedDocument,
    saveMessage: DocumentCompletion,
  ): Promise<void> {
    return this.receive(beneficiary, caseFileId, file, {
      channel: DocumentChannel.Online,
      complete: saveMessage,
    });
  }

  private async receive(
    beneficiary: UserAccount,
    caseFileId: string,
    file: UploadedDocument | undefined,
    {
      requestId,
      channel,
      complete,
    }: {
      requestId?: string;
      channel: DocumentChannel;
      complete?: DocumentCompletion;
    },
  ): Promise<void> {
    const { name } = await this.storeWith(file, async (document, manager) => {
      const obsoleteStorageKeys = await this.addDocument(
        await this.lockOpenFor(beneficiary, caseFileId, manager),
        { document, requestId, channel, author: beneficiary },
        manager,
      );
      await complete?.(
        await manager.findOneByOrFail(CaseFileDocument, {
          storageKey: document.storageKey,
        }),
        manager,
      );
      return obsoleteStorageKeys;
    });
    const { agentId, reference } = await this.findCaseFile(caseFileId);
    await this.notificationsService.informAgent(agentId, {
      kind: NotificationKind.Document,
      text: `Document reçu de ${getFullName(beneficiary)} : ${name} (${reference}).`,
      path: `/espace-pro/dossiers/${caseFileId}`,
    });
  }

  private findCaseFile(id: string): Promise<CaseFile> {
    return this.dataSource.getRepository(CaseFile).findOneOrFail({
      where: { id },
      relations: { beneficiary: true },
    });
  }

  /**
   * Le fichier est écrit avant la base, puis effacé si elle refuse : elle ne cite jamais un fichier absent.
   * `work` renvoie les fichiers devenus inutiles.
   */
  private async storeWith(
    file: UploadedDocument | undefined,
    work: (
      document: StoredDocument,
      manager: EntityManager,
    ) => Promise<string[]>,
  ): Promise<StoredDocument> {
    const document = await this.documentStorage.store(file);
    let obsoleteStorageKeys: string[];
    try {
      obsoleteStorageKeys = await this.dataSource.transaction((manager) =>
        work(document, manager),
      );
    } catch (error) {
      await this.documentStorage.delete([document.storageKey]);
      throw error;
    }
    await this.documentStorage.delete(obsoleteStorageKeys);
    return document;
  }

  private async addDocument(
    caseFile: CaseFile,
    {
      document,
      requestId,
      channel,
      author,
    }: {
      document: StoredDocument;
      requestId?: string;
      channel: DocumentChannel;
      author?: UserAccount;
    },
    manager: EntityManager,
  ): Promise<string[]> {
    const request = requestId
      ? await this.findRequest(caseFile.id, requestId, manager)
      : null;
    const previousDocuments = request
      ? await manager.findBy(CaseFileDocument, {
          requestedDocumentId: request.id,
        })
      : [];
    if (
      previousDocuments.some(({ status }) => status !== DocumentStatus.Refused)
    )
      throw new ConflictException('This document has already been received');
    await manager.insert(CaseFileDocument, {
      ...document,
      caseFileId: caseFile.id,
      requestedDocumentId: request?.id ?? null,
      channel,
    });
    // Le fichier refusé auparavant ne sert plus : seule sa trace est gardée.
    const obsoleteDocuments = previousDocuments.filter(
      ({ storageKey }) => storageKey,
    );
    if (obsoleteDocuments.length > 0)
      await manager.update(
        CaseFileDocument,
        { id: In(obsoleteDocuments.map(({ id }) => id)) },
        { storageKey: null },
      );
    const actions: Record<DocumentChannel, string> = {
      [DocumentChannel.Online]: 'Document envoyé en ligne',
      [DocumentChannel.UploadLink]: 'Document envoyé avec un lien sécurisé',
      [DocumentChannel.Agency]: "Document reçu à l'agence",
      [DocumentChannel.ProvidedByAgency]: 'Document remis au bénéficiaire',
    };
    await this.record(
      caseFile,
      `${actions[channel]} : ${request?.name ?? document.name}`,
      manager,
      author,
    );
    return obsoleteDocuments.map(({ storageKey }) => storageKey as string);
  }

  /** Dossier du bénéficiaire lui-même, verrouillé pendant l'envoi. */
  private async lockOpenFor(
    beneficiary: UserAccount,
    id: string,
    manager: EntityManager,
  ): Promise<CaseFile> {
    const caseFile = await manager.findOne(CaseFile, {
      where: { id, beneficiaryId: beneficiary.id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!caseFile) throw new NotFoundException();
    if (caseFile.closedAt)
      throw new ConflictException('This case file is closed');
    return Object.assign(caseFile, { beneficiary });
  }

  private async findRequest(
    caseFileId: string,
    id: string,
    manager: EntityManager,
  ): Promise<RequestedDocument> {
    const request = await manager.findOneBy(RequestedDocument, {
      id,
      caseFileId,
    });
    if (!request) throw new NotFoundException('Unknown requested document');
    return request;
  }

  private async findDocumentToVerify(
    requestedDocumentId: string,
    manager: EntityManager,
  ): Promise<CaseFileDocument> {
    const document = await manager.findOneBy(CaseFileDocument, {
      requestedDocumentId,
      status: DocumentStatus.Received,
    });
    if (!document)
      throw new ConflictException('There is no document to verify');
    return document;
  }

  private async openDocument(criteria: {
    id: string;
    caseFileId?: string;
    channel?: DocumentChannel;
    caseFile?: { beneficiaryId: string };
  }): Promise<StreamableFile> {
    const document = await this.dataSource
      .getRepository(CaseFileDocument)
      .findOneBy({ ...criteria, storageKey: Not(IsNull()) });
    if (!document) throw new NotFoundException();
    return this.documentStorage.open(document);
  }

  private async getReminderDay(manager: EntityManager): Promise<string> {
    const { documentReminderInDays } = await this.settingsService.getValue(
      'time-limits',
      manager,
    );
    return addDays(getParisToday(), documentReminderInDays);
  }

  private record(
    caseFile: CaseFile,
    action: string,
    manager: EntityManager,
    author?: UserAccount,
  ): Promise<void> {
    return this.accessService.record(caseFile, action, manager, {
      type: ActivityType.Document,
      author,
    });
  }
}
