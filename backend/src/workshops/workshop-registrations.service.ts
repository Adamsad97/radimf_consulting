import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import {
  formatLongDay,
  formatTime,
  toParisDateTime,
} from '../date-time/paris-time.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { isReminderAhead } from '../scheduled-tasks/reminder-time.js';
import {
  getFullName,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import { WorkshopRegistration, WorkshopSession } from './workshop.entity.js';
import type { Participant } from './workshops.schemas.js';

export type RegistrationResult = { isOnWaitingList: boolean };

/** « Mes démarches en ligne » : jeudi 10 décembre 2026, 14 h 00 – 16 h 00, Agence RADIMF. */
export const describeSession = ({
  title,
  day,
  startTime,
  endTime,
  location,
}: WorkshopSession): string =>
  `« ${title} » : ${formatLongDay(day)}, ${formatTime(startTime)} – ${formatTime(endTime)}, ${location}.`;

/** Une session se modifie, et reçoit des inscriptions, jusqu'à son début. */
export const isOpen = ({
  cancelledAt,
  day,
  startTime,
}: WorkshopSession): boolean =>
  !cancelledAt && `${day} ${startTime}` > toParisDateTime(new Date());

export function requireOpen(session: WorkshopSession): void {
  if (!isOpen(session))
    throw new ConflictException('This workshop session is no longer open');
}

const normalizeName = (
  person: Pick<UserAccount, 'firstName' | 'lastName'>,
): string =>
  getFullName(person)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Inscriptions, quelle que soit leur origine : page publique, espace bénéficiaire ou agence. */
@Injectable()
export class WorkshopRegistrationsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /** La réponse ne dit pas si l'adresse était déjà inscrite : seul l'e-mail envoyé donne la situation réelle. */
  async registerVisitor(
    sessionId: string,
    participant: Participant,
  ): Promise<RegistrationResult> {
    const { session, registration, isOnWaitingList, wouldWait } =
      await this.dataSource.transaction(async (manager) => {
        const session = await this.lockOpenSession(sessionId, manager);
        const registrations = await this.findRegistrations(sessionId, manager);
        const existingIndex = registrations.findIndex(
          ({ email }) => email === participant.email,
        );
        const wouldWait = registrations.length >= session.capacity;
        if (existingIndex >= 0)
          return {
            session,
            registration: registrations[existingIndex],
            isOnWaitingList: existingIndex >= session.capacity,
            wouldWait,
          };
        const registration = await this.save(
          session,
          participant,
          { isAddedByAgency: false, isOnWaitingList: wouldWait },
          manager,
        );
        return { session, registration, isOnWaitingList: wouldWait, wouldWait };
      });
    await this.confirm(session, registration, isOnWaitingList);
    return { isOnWaitingList: wouldWait };
  }

  /** Inscription d'un bénéficiaire connecté, ou d'une personne par l'agence. */
  async register(
    sessionId: string,
    participant: Participant,
    isAddedByAgency: boolean,
    checkAccess?: (session: WorkshopSession) => void,
  ): Promise<RegistrationResult> {
    const { session, registration, isOnWaitingList } =
      await this.dataSource.transaction(async (manager) => {
        const session = await this.lockOpenSession(
          sessionId,
          manager,
          checkAccess,
        );
        const registrations = await this.findRegistrations(sessionId, manager);
        if (
          registrations.some(
            (existing) =>
              existing.email === participant.email ||
              (isAddedByAgency &&
                normalizeName(existing) === normalizeName(participant)),
          )
        )
          throw new ConflictException('This person is already on the list');
        const isOnWaitingList = registrations.length >= session.capacity;
        const registration = await this.save(
          session,
          participant,
          { isAddedByAgency, isOnWaitingList },
          manager,
        );
        return { session, registration, isOnWaitingList };
      });
    await this.confirm(session, registration, isOnWaitingList);
    return { isOnWaitingList };
  }

  /** La première personne en attente obtient la place libérée. */
  async unregister(
    sessionId: string,
    isRequested: (registration: WorkshopRegistration) => boolean,
    {
      isByAgency,
      checkAccess,
    }: {
      isByAgency: boolean;
      checkAccess?: (session: WorkshopSession) => void;
    },
  ): Promise<void> {
    const { session, registration, promoted } =
      await this.dataSource.transaction(async (manager) => {
        const session = await this.lockOpenSession(
          sessionId,
          manager,
          checkAccess,
        );
        const registrations = await this.findRegistrations(sessionId, manager);
        const index = registrations.findIndex(isRequested);
        if (index < 0) throw new NotFoundException();
        const registration = registrations[index];
        await manager.delete(WorkshopRegistration, { id: registration.id });
        await this.record(
          "Désinscription d'un atelier",
          registration,
          session,
          manager,
        );
        const promoted =
          index < session.capacity
            ? registrations.slice(session.capacity, session.capacity + 1)
            : [];
        await this.promote(session, promoted, manager);
        return { session, registration, promoted };
      });
    if (isByAgency)
      await this.inform(
        registration,
        `Vous n'êtes plus inscrit(e) à l'atelier ${describeSession(session)}`,
      );
    await this.informPromoted(session, promoted);
  }

  /** Verrouillée jusqu'à la fin de la transaction : deux personnes ne prennent pas la même place. */
  async lockSession(
    id: string,
    manager: EntityManager,
  ): Promise<WorkshopSession> {
    const session = await manager.findOne(WorkshopSession, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!session) throw new NotFoundException();
    session.facilitator = await manager.findOneByOrFail(UserAccount, {
      id: session.facilitatorId,
    });
    return session;
  }

  /** Dans l'ordre d'arrivée. */
  findRegistrations(
    sessionId: string,
    manager: EntityManager,
  ): Promise<WorkshopRegistration[]> {
    return manager.find(WorkshopRegistration, {
      where: { sessionId },
      relations: { beneficiary: true },
      order: { arrivalNumber: 'ASC' },
    });
  }

  /** Un rappel déjà parti ne concernait que les inscrits : ces personnes ne l'ont pas reçu. */
  async promote(
    { day }: WorkshopSession,
    promoted: WorkshopRegistration[],
    manager: EntityManager,
  ): Promise<void> {
    for (const { id } of promoted)
      await manager.update(
        WorkshopRegistration,
        { id },
        { isReminderPending: isReminderAhead(day) },
      );
  }

  async informPromoted(
    session: WorkshopSession,
    promoted: WorkshopRegistration[],
  ): Promise<void> {
    for (const registration of promoted)
      await this.inform(
        registration,
        `Une place s'est libérée : vous êtes inscrit(e) à l'atelier ${describeSession(session)}`,
      );
  }

  /** Dans l'espace de la personne si elle a un compte, et par e-mail à l'adresse donnée à l'inscription. */
  async inform(
    { beneficiary, firstName, lastName, email }: WorkshopRegistration,
    text: string,
  ): Promise<void> {
    const hasAccount = beneficiary?.status === UserAccountStatus.Active;
    const path = hasAccount ? '/espace-beneficiaire/ateliers' : '/ateliers';
    if (hasAccount)
      await this.notificationsService.informBeneficiary(beneficiary, {
        kind: NotificationKind.Workshop,
        text,
        path,
      });
    await this.notificationsService.emailInformation(
      { accountId: beneficiary?.id, firstName, lastName, email },
      text,
      path,
    );
  }

  record(
    action: string,
    person: Pick<UserAccount, 'firstName' | 'lastName'>,
    { title }: WorkshopSession,
    manager: EntityManager,
  ): Promise<void> {
    return this.activityLogService.record(
      {
        type: ActivityType.Workshop,
        action,
        subject: `${getFullName(person)} · ${title}`,
      },
      manager,
    );
  }

  private async lockOpenSession(
    id: string,
    manager: EntityManager,
    checkAccess?: (session: WorkshopSession) => void,
  ): Promise<WorkshopSession> {
    const session = await this.lockSession(id, manager);
    checkAccess?.(session);
    requireOpen(session);
    return session;
  }

  private async save(
    session: WorkshopSession,
    participant: Participant,
    {
      isAddedByAgency,
      isOnWaitingList,
    }: { isAddedByAgency: boolean; isOnWaitingList: boolean },
    manager: EntityManager,
  ): Promise<WorkshopRegistration> {
    const beneficiary = await manager.findOneBy(UserAccount, {
      email: participant.email,
      role: UserRole.Beneficiary,
    });
    const registration = await manager.save(
      manager.create(WorkshopRegistration, {
        ...participant,
        sessionId: session.id,
        beneficiaryId: beneficiary?.id ?? null,
        isAddedByAgency,
        isReminderPending: isReminderAhead(session.day),
      }),
    );
    await this.record(
      isOnWaitingList
        ? "Ajout en liste d'attente d'un atelier"
        : 'Inscription à un atelier',
      participant,
      session,
      manager,
    );
    return Object.assign(registration, { beneficiary });
  }

  private confirm(
    session: WorkshopSession,
    registration: WorkshopRegistration,
    isOnWaitingList: boolean,
  ): Promise<void> {
    return this.inform(
      registration,
      isOnWaitingList
        ? `Vous êtes en liste d'attente pour l'atelier ${describeSession(session)} Nous vous écrirons si une place se libère.`
        : `Votre inscription est confirmée à l'atelier ${describeSession(session)}`,
    );
  }
}
