import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  In,
  IsNull,
  MoreThanOrEqual,
  Not,
  type DataSource,
  type EntityManager,
  type FindOptionsWhere,
} from 'typeorm';
import {
  ActivityLogEntry,
  ActivityType,
} from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import {
  Appointment,
  AppointmentStatus,
} from '../appointments/appointment.entity.js';
import { AccountLink } from '../authentication/account-link.entity.js';
import { SessionEntity } from '../authentication/session.entity.js';
import { SignInChallenge } from '../authentication/sign-in-challenge.entity.js';
import {
  CaseFileEntry,
  CaseFileStep,
  CaseFileTransfer,
  FollowUpAction,
} from '../case-files/case-file-contents.entity.js';
import {
  CaseFileDocument,
  RequestedDocument,
} from '../case-files/case-file-document.entity.js';
import { CaseFile } from '../case-files/case-file.entity.js';
import { UploadLink } from '../case-files/upload-link.entity.js';
import {
  Conversation,
  ConversationMessage,
} from '../conversations/conversation.entity.js';
import { getParisToday } from '../date-time/paris-time.js';
import { DocumentStorageService } from '../documents/document-storage.service.js';
import { SentEmail } from '../emails/sent-email.entity.js';
import { Notification } from '../notifications/notification.entity.js';
import { SurveyInvitation } from '../satisfaction/survey.entity.js';
import {
  getFullName,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import { WorkshopRegistration } from '../workshops/workshop.entity.js';

const ANONYMOUS_PERSON = { firstName: 'Bénéficiaire', lastName: 'anonymisé' };
/** Domaine réservé, qui ne reçoit aucun e-mail. */
export const ANONYMOUS_EMAIL_DOMAIN = '@anonyme.invalid';

/** Nom entier seulement : « Jean Do » ne doit pas toucher « Jean Dominique ». */
const createNamePattern = (name: string): string =>
  `(?<![[:alnum:]])${name.replace(/[^\p{L}\p{N} ]/gu, '\\$&')}(?![[:alnum:]])`;

/** Ce que la plateforme garde sur une personne : l'exporter, l'effacer. */
@Injectable()
export class PersonalDataService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly documentStorage: DocumentStorageService,
  ) {}

  /**
   * Droit d'accès et de portabilité. Le fichier est remis à la personne : ses intitulés sont en français.
   * Les observations internes n'y sont pas, mais leur nombre est indiqué : leur communication se décide au cas par cas.
   */
  async export(beneficiaryId: string) {
    const { manager } = this.dataSource;
    const beneficiary = await manager.findOne(UserAccount, {
      where: {
        id: beneficiaryId,
        role: UserRole.Beneficiary,
        anonymizedAt: IsNull(),
      },
      relations: { referentAgent: true },
    });
    if (!beneficiary) throw new NotFoundException();
    const caseFiles = await manager.find(CaseFile, {
      where: { beneficiaryId },
      relations: { agent: true },
      order: { openedAt: 'ASC' },
    });
    const caseFileId = In(caseFiles.map(({ id }) => id));
    const steps = await manager.find(CaseFileStep, {
      where: { caseFileId },
      order: { position: 'ASC' },
    });
    const requests = await manager.find(RequestedDocument, {
      where: { caseFileId },
      order: { requestedAt: 'ASC' },
    });
    const documents = await manager.find(CaseFileDocument, {
      where: { caseFileId },
      order: { receivedAt: 'ASC' },
    });
    const entries = await manager.find(CaseFileEntry, {
      where: { caseFileId },
      order: { createdAt: 'ASC' },
    });
    const appointments = await manager.find(Appointment, {
      where: { beneficiaryId },
      relations: { agent: true, serviceOffering: true },
      order: { day: 'ASC', startTime: 'ASC' },
    });
    const messages = await manager.find(ConversationMessage, {
      where: { conversation: { beneficiaryId } },
      relations: { conversation: true },
      order: { sentAt: 'ASC' },
    });
    const registrations = await manager.find(WorkshopRegistration, {
      where: this.findRegistrationsOf(beneficiary),
      relations: { session: true },
      order: { session: { day: 'ASC' } },
    });
    const sentEmails = await manager.find(SentEmail, {
      where: { recipientId: beneficiaryId },
      order: { lastAttemptAt: 'ASC' },
    });
    const notifications = await manager.find(Notification, {
      where: { recipientId: beneficiaryId },
      order: { createdAt: 'ASC' },
    });
    const activities = await manager.find(ActivityLogEntry, {
      where: { authorAccountId: beneficiaryId },
      order: { id: 'ASC' },
    });
    await this.activityLogService.record({
      type: ActivityType.Account,
      action: "Données d'un bénéficiaire exportées (RGPD)",
      subject: getFullName(beneficiary),
    });
    return {
      'Export du': getParisToday(),
      Coordonnées: {
        Prénom: beneficiary.firstName,
        Nom: beneficiary.lastName,
        'E-mail': beneficiary.email,
        Téléphone: beneficiary.phoneNumber,
        'Compte en ligne': beneficiary.status === UserAccountStatus.Active,
        'Fiche créée le': beneficiary.createdAt,
        'Dernière connexion': beneficiary.lastSignedInAt,
      },
      'Agent référent':
        beneficiary.referentAgent && getFullName(beneficiary.referentAgent),
      'Rendez-vous': appointments.map(
        ({
          day,
          startTime,
          status,
          serviceOffering,
          agent,
          notes,
          cancellationReason,
        }) => ({
          Jour: day,
          Heure: startTime,
          Prestation: serviceOffering.title,
          Agent: getFullName(agent),
          État: {
            confirmed: 'Confirmé',
            completed: 'Effectué',
            absent: 'Absence',
            cancelled: 'Annulé',
          }[status],
          Précisions: notes,
          "Motif d'annulation": cancellationReason,
        }),
      ),
      Dossiers: caseFiles.map(
        ({ id, reference, title, agent, openedAt, closedAt }) => {
          const ofCaseFile = (item: { caseFileId: string }) =>
            item.caseFileId === id;
          const caseFileEntries = entries.filter(ofCaseFile);
          return {
            Référence: reference,
            Type: title,
            Agent: getFullName(agent),
            'Ouvert le': openedAt,
            'Clôturé le': closedAt,
            Étapes: steps.filter(ofCaseFile).map((step) => ({
              Étape: step.title,
              'Terminée le': step.completedAt,
            })),
            'Pièces demandées': requests.filter(ofCaseFile).map((request) => ({
              Pièce: request.name,
              'Demandée le': request.requestedAt,
            })),
            Documents: documents.filter(ofCaseFile).map((document) => ({
              Fichier: document.name,
              'Reçu le': document.receivedAt,
              'Motif de refus': document.refusalReason,
            })),
            'Comptes rendus': caseFileEntries
              .filter(({ kind }) => kind === 'report')
              .map((report) => ({
                Titre: report.title,
                Texte: report.text,
                'Écrit le': report.createdAt,
              })),
            "Nombre d'observations internes": caseFileEntries.filter(
              ({ kind }) => kind !== 'report',
            ).length,
          };
        },
      ),
      Messages: messages.map(
        ({ conversation, isFromStaff, text, attachmentName, sentAt }) => ({
          Objet: conversation.subject,
          De: isFromStaff ? 'RADIMF' : getFullName(beneficiary),
          Texte: text,
          'Fichier joint': attachmentName,
          'Envoyé le': sentAt,
        }),
      ),
      Ateliers: registrations.map(({ session, specialNeeds, attendance }) => ({
        Atelier: session.title,
        Jour: session.day,
        'Besoin particulier': specialNeeds,
        Présence:
          attendance &&
          { present: 'Présent(e)', absent: 'Absent(e)' }[attendance],
      })),
      'E-mails envoyés': sentEmails.map(
        ({ subject, recipientAddress, lastAttemptAt }) => ({
          Objet: subject,
          Adresse: recipientAddress,
          'Envoyé le': lastAttemptAt,
        }),
      ),
      Notifications: notifications.map(({ text, createdAt }) => ({
        Texte: text,
        'Reçue le': createdAt,
      })),
      "Journal d'activité": activities.map(
        ({ action, subject, occurredAt }) => ({
          Action: action,
          Objet: subject,
          Date: occurredAt,
        }),
      ),
    };
  }

  /** Droit à l'effacement. Rendez-vous et dossiers restent comptés, sans rien qui permette de reconnaître la personne. */
  async anonymize(beneficiaryId: string): Promise<void> {
    const storageKeys = await this.dataSource.transaction(async (manager) => {
      const beneficiary = await manager.findOne(UserAccount, {
        where: {
          id: beneficiaryId,
          role: UserRole.Beneficiary,
          anonymizedAt: IsNull(),
        },
        lock: { mode: 'pessimistic_write' },
      });
      if (!beneficiary) throw new NotFoundException();
      await this.requireNothingInProgress(beneficiary, manager);
      const caseFiles = await manager.findBy(CaseFile, { beneficiaryId });
      const deletedStorageKeys: string[] = [];
      for (const { id, archivedAt } of caseFiles)
        if (!archivedAt)
          deletedStorageKeys.push(...(await this.emptyCaseFile(id, manager)));
      deletedStorageKeys.push(
        ...(await this.deleteConversations({ beneficiaryId }, manager)),
      );
      await manager.query(
        'DELETE FROM case_file_associated_beneficiaries WHERE beneficiary_id = $1',
        [beneficiaryId],
      );
      await manager.update(
        Appointment,
        { beneficiaryId },
        { notes: '', cancellationReason: null, isSurveyPending: false },
      );
      await this.anonymizeRegistrations(
        this.findRegistrationsOf(beneficiary),
        manager,
      );
      await manager.delete(SurveyInvitation, { beneficiaryId });
      await manager.delete(Notification, { recipientId: beneficiaryId });
      await manager.delete(SentEmail, { recipientId: beneficiaryId });
      if (beneficiary.email)
        await manager.delete(SentEmail, {
          recipientAddress: beneficiary.email,
          recipientId: IsNull(),
        });
      await manager.delete(AccountLink, { userAccountId: beneficiaryId });
      await manager.delete(SignInChallenge, { userAccountId: beneficiaryId });
      await manager.delete(SessionEntity, { userId: beneficiaryId });
      await this.removeName(beneficiary, caseFiles, manager);
      await manager.update(
        UserAccount,
        { id: beneficiaryId },
        {
          ...ANONYMOUS_PERSON,
          email: null,
          phoneNumber: null,
          passwordHash: null,
          status: UserAccountStatus.Invited,
          twoFactorEnabled: false,
          referentAgentId: null,
          lastSignedInAt: null,
          anonymizedAt: new Date(),
        },
      );
      await this.activityLogService.record(
        {
          type: ActivityType.Account,
          action: "Fiche d'un bénéficiaire anonymisée (RGPD)",
        },
        manager,
      );
      return deletedStorageKeys;
    });
    await this.documentStorage.delete(storageKeys);
  }

  /** Durée de conservation écoulée : il ne reste du dossier que sa référence, ses dates et ses étapes. */
  async archiveCaseFile(id: string): Promise<void> {
    await this.documentStorage.delete(
      await this.dataSource.transaction((manager) =>
        this.emptyCaseFile(id, manager),
      ),
    );
  }

  /** Inscriptions gardées pour compter les participants, sans identité ni besoin particulier. */
  async anonymizeRegistrations(
    where: FindOptionsWhere<WorkshopRegistration>[],
    manager: EntityManager,
  ): Promise<void> {
    const registrations = await manager.findBy(WorkshopRegistration, where);
    for (const { id } of registrations)
      await manager.update(
        WorkshopRegistration,
        { id },
        {
          ...ANONYMOUS_PERSON,
          email: `${id}${ANONYMOUS_EMAIL_DOMAIN}`,
          phoneNumber: null,
          specialNeeds: '',
          beneficiaryId: null,
          isReminderPending: false,
          isSurveyPending: false,
        },
      );
  }

  /** Une personne a pu s'inscrire à un atelier avant d'avoir une fiche : son adresse la relie. */
  private findRegistrationsOf({
    id,
    email,
  }: UserAccount): FindOptionsWhere<WorkshopRegistration>[] {
    return [{ beneficiaryId: id }, ...(email ? [{ email }] : [])];
  }

  /** L'agence doit d'abord annuler ou clôturer ce qui est en cours : on ne pourrait plus prévenir la personne. */
  private async requireNothingInProgress(
    beneficiary: UserAccount,
    manager: EntityManager,
  ): Promise<void> {
    const today = MoreThanOrEqual(getParisToday());
    const isSomethingInProgress =
      (await manager.existsBy(CaseFile, {
        beneficiaryId: beneficiary.id,
        closedAt: IsNull(),
      })) ||
      (await manager.existsBy(Appointment, {
        beneficiaryId: beneficiary.id,
        status: AppointmentStatus.Confirmed,
        day: today,
      })) ||
      (await manager.existsBy(
        WorkshopRegistration,
        this.findRegistrationsOf(beneficiary).map((where) => ({
          ...where,
          session: { day: today, cancelledAt: IsNull() },
        })),
      ));
    if (isSomethingInProgress)
      throw new ConflictException(
        'This person still has an open case file, an upcoming appointment or workshop',
      );
  }

  /** Renvoie les fichiers à supprimer du disque, une fois la base à jour. */
  private async emptyCaseFile(
    caseFileId: string,
    manager: EntityManager,
  ): Promise<string[]> {
    const storageKeys = await this.deleteConversations({ caseFileId }, manager);
    const documents = await manager.findBy(CaseFileDocument, {
      caseFileId,
      storageKey: Not(IsNull()),
    });
    for (const entity of [
      CaseFileDocument,
      RequestedDocument,
      CaseFileEntry,
      FollowUpAction,
      UploadLink,
    ])
      await manager.delete(entity, { caseFileId });
    await manager.update(CaseFileTransfer, { caseFileId }, { note: '' });
    await manager.query(
      'DELETE FROM case_file_associated_beneficiaries WHERE case_file_id = $1',
      [caseFileId],
    );
    await manager.update(
      CaseFile,
      { id: caseFileId },
      { archivedAt: new Date() },
    );
    return [
      ...storageKeys,
      ...documents.flatMap(({ storageKey }) => storageKey ?? []),
    ];
  }

  private async deleteConversations(
    where: FindOptionsWhere<Conversation>,
    manager: EntityManager,
  ): Promise<string[]> {
    const messages = await manager.findBy(ConversationMessage, {
      conversation: where,
      attachmentStorageKey: Not(IsNull()),
    });
    await manager.delete(Conversation, where);
    return messages.flatMap(
      ({ attachmentStorageKey }) => attachmentStorageKey ?? [],
    );
  }

  /**
   * Efface le nom dans le journal et dans les notifications des agents.
   * S'il est aussi celui d'une autre personne, seules les lignes de ses dossiers changent : le reste peut parler de l'autre.
   */
  private async removeName(
    beneficiary: UserAccount,
    caseFiles: CaseFile[],
    manager: EntityManager,
  ): Promise<void> {
    const { id, firstName, lastName } = beneficiary;
    await manager.update(
      ActivityLogEntry,
      { authorAccountId: id },
      { authorName: getFullName(ANONYMOUS_PERSON) },
    );
    const isNameShared = await manager.existsBy(UserAccount, {
      id: Not(id),
      firstName,
      lastName,
    });
    const namePattern = createNamePattern(getFullName(beneficiary));
    await manager.query(
      `UPDATE activity_log_entries
       SET action = regexp_replace(action, $1, $2, 'g'), subject = regexp_replace(subject, $1, $2, 'g')
       WHERE (action ~ $1 OR subject ~ $1)
         AND ($3::text[] IS NULL OR split_part(subject, ' · ', 1) = ANY($3) OR author_account_id = $4)`,
      [
        namePattern,
        getFullName(ANONYMOUS_PERSON),
        isNameShared ? caseFiles.map(({ reference }) => reference) : null,
        id,
      ],
    );
    if (!isNameShared)
      await manager.query('DELETE FROM notifications WHERE text ~ $1', [
        namePattern,
      ]);
  }
}
