import { AuthenticationContext } from '@nestjs/authentication';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  In,
  type DataSource,
  type EntityManager,
  type SelectQueryBuilder,
} from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { getParisToday, toParisDateTime } from '../date-time/paris-time.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { isReminderAhead } from '../scheduled-tasks/reminder-time.js';
import {
  maskEmail,
  maskPhoneNumber,
} from '../user-accounts/account-identifiers.js';
import {
  getFullName,
  getShortName,
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';
import type { SortedPagination } from '../validation/readers.js';
import {
  describeSession,
  isOpen,
  requireOpen,
  WorkshopRegistrationsService,
  type RegistrationResult,
} from './workshop-registrations.service.js';
import {
  WorkshopRegistration,
  WorkshopSession,
  type WorkshopAttendance,
} from './workshop.entity.js';
import type {
  Participant,
  ParticipantField,
  ParticipantReminder,
  SessionDetails,
  SessionSearch,
} from './workshops.schemas.js';

const REVEAL_ACTIONS: Record<ParticipantField, string> = {
  email: "E-mail d'un participant affiché",
  phoneNumber: "Téléphone d'un participant affiché",
};
const IS_UPCOMING = `session.cancelledAt IS NULL AND session.day >= :today`;

/** Les présences se notent à partir du jour de l'atelier. */
const isAttendanceOpen = ({ cancelledAt, day }: WorkshopSession): boolean =>
  !cancelledAt && day <= getParisToday();

/** Un changement de titre ou de programme n'oblige personne à modifier son agenda. */
const isMoved = (session: WorkshopSession, details: SessionDetails): boolean =>
  (['day', 'startTime', 'endTime', 'location'] as const).some(
    (field) => session[field] !== details[field],
  );

/** Sessions d'atelier. L'administrateur les programme ; un agent gère les participants de celles qu'il anime (ou d'un collègue suspendu qu'il remplace). */
@Injectable()
export class WorkshopsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly authenticationContext: AuthenticationContext,
    private readonly notificationsService: NotificationsService,
    private readonly registrationsService: WorkshopRegistrationsService,
    private readonly userAccountsService: UserAccountsService,
  ) {}

  /** Page publique : aucune information sur les participants. */
  async findUpcoming({ page, pageSize, order }: SortedPagination) {
    const [sessions, totalCount] = await this.createQuery()
      .where(IS_UPCOMING, { today: getParisToday() })
      .orderBy('session.day', order)
      .addOrderBy('session.startTime', order)
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .getManyAndCount();
    return {
      sessions: await this.describe(sessions, { isForStaff: false }),
      totalCount,
    };
  }

  /** Celles du site, et les annulées où la personne était inscrite. `waitingRank` : nul pour une place obtenue. */
  async findForBeneficiary(beneficiaryId: string) {
    const ownRegistrations = await this.dataSource
      .getRepository(WorkshopRegistration)
      .findBy({ beneficiaryId });
    const ownSessionIds = ownRegistrations.map(({ sessionId }) => sessionId);
    const sessions = await this.createQuery()
      .where('session.day >= :today', { today: getParisToday() })
      .andWhere(
        '(session.cancelledAt IS NULL OR session.id = ANY(:ownSessionIds))',
        { ownSessionIds },
      )
      .orderBy('session.day')
      .addOrderBy('session.startTime')
      .getMany();
    const registrations = await this.dataSource
      .getRepository(WorkshopRegistration)
      .find({
        select: { id: true, sessionId: true, beneficiaryId: true },
        where: { sessionId: In(ownSessionIds) },
        order: { arrivalNumber: 'ASC' },
      });
    return (await this.describe(sessions, { isForStaff: false })).map(
      (session) => {
        const index = registrations
          .filter(({ sessionId }) => sessionId === session.id)
          .findIndex(
            (registration) => registration.beneficiaryId === beneficiaryId,
          );
        return {
          ...session,
          registration:
            index < 0
              ? null
              : {
                  waitingRank:
                    index < session.capacity
                      ? null
                      : index - session.capacity + 1,
                },
        };
      },
    );
  }

  /** Tous les ateliers où une personne est ou était inscrite, du plus récent au plus ancien. */
  async findRegisteredBy(beneficiaryId: string) {
    const registrationRepository =
      this.dataSource.getRepository(WorkshopRegistration);
    const ownRegistrations = await registrationRepository.find({
      where: { beneficiaryId },
      relations: { session: true },
      order: { session: { day: 'DESC', startTime: 'DESC' } },
    });
    const registrations = await registrationRepository.find({
      select: { id: true, sessionId: true },
      where: { sessionId: In(ownRegistrations.map((own) => own.sessionId)) },
      order: { arrivalNumber: 'ASC' },
    });
    return ownRegistrations.map(({ id, session, attendance }) => ({
      sessionId: session.id,
      title: session.title,
      day: session.day,
      startTime: session.startTime,
      endTime: session.endTime,
      isCancelled: session.cancelledAt !== null,
      isOnWaitingList:
        registrations
          .filter(({ sessionId }) => sessionId === session.id)
          .findIndex((registration) => registration.id === id) >=
        session.capacity,
      attendance,
    }));
  }

  async findPage({ tab, page, pageSize, order }: SessionSearch) {
    const query = this.createQuery()
      .where(tab === 'upcoming' ? `(${IS_UPCOMING})` : `NOT (${IS_UPCOMING})`, {
        today: getParisToday(),
      })
      .orderBy('session.day', order)
      .addOrderBy('session.startTime', order)
      .offset((page - 1) * pageSize)
      .limit(pageSize);
    if (this.viewer.role !== UserRole.Administrator)
      query.andWhere(
        ':viewerId IN (session.facilitatorId, facilitator.substituteAccountId)',
        { viewerId: this.viewer.id },
      );
    const [sessions, totalCount] = await query.getManyAndCount();
    return {
      sessions: await this.describe(sessions, { isForStaff: true }),
      totalCount,
    };
  }

  async findOne(id: string) {
    const session = await this.createQuery()
      .where('session.id = :id', { id })
      .getOne();
    if (!session) throw new NotFoundException();
    this.requireAccess(session);
    const [description] = await this.describe([session], { isForStaff: true });
    const registrations = await this.registrationsService.findRegistrations(
      id,
      this.dataSource.manager,
    );
    return {
      ...description,
      registrations: registrations.map((registration, index) => ({
        id: registration.id,
        firstName: registration.firstName,
        lastName: registration.lastName,
        maskedEmail: maskEmail(registration.email),
        maskedPhoneNumber:
          registration.phoneNumber && maskPhoneNumber(registration.phoneNumber),
        specialNeeds: registration.specialNeeds,
        isAddedByAgency: registration.isAddedByAgency,
        isOnWaitingList: index >= session.capacity,
        attendance: registration.attendance,
      })),
    };
  }

  async schedule(details: SessionDetails): Promise<{ id: string }> {
    this.requireFuture(details);
    const session = await this.dataSource.transaction(async (manager) => {
      await this.userAccountsService.lockActiveAgent(
        details.facilitatorId,
        manager,
      );
      const savedSession = await manager.save(
        manager.create(WorkshopSession, details),
      );
      await this.record(
        "Session d'atelier programmée",
        savedSession.title,
        manager,
      );
      return savedSession;
    });
    await this.informFacilitator(session, "Vous animez l'atelier");
    return { id: session.id };
  }

  /** Plus de places : les premières personnes en attente les obtiennent. Moins : jamais au-dessous du nombre d'inscrits. */
  async update(id: string, details: SessionDetails): Promise<void> {
    this.requireFuture(details);
    const { session, previousSession, registrations } =
      await this.dataSource.transaction(async (manager) => {
        const previousSession = await this.registrationsService.lockSession(
          id,
          manager,
        );
        requireOpen(previousSession);
        if (details.facilitatorId !== previousSession.facilitatorId)
          await this.userAccountsService.lockActiveAgent(
            details.facilitatorId,
            manager,
          );
        const registrations = await this.registrationsService.findRegistrations(
          id,
          manager,
        );
        if (
          details.capacity <
          Math.min(registrations.length, previousSession.capacity)
        )
          throw new ConflictException(
            'The capacity must not be lower than the number of registered people',
          );
        await manager.update(WorkshopSession, { id }, details);
        const session = Object.assign(
          manager.create(WorkshopSession, previousSession),
          details,
        );
        if (session.day !== previousSession.day)
          await manager.update(
            WorkshopRegistration,
            { sessionId: id },
            { isReminderPending: isReminderAhead(session.day) },
          );
        await this.registrationsService.promote(
          session,
          registrations.slice(previousSession.capacity, session.capacity),
          manager,
        );
        await this.record("Session d'atelier modifiée", session.title, manager);
        return { session, previousSession, registrations };
      });
    if (isMoved(previousSession, details))
      for (const registration of registrations)
        await this.registrationsService.inform(
          registration,
          `L'atelier « ${previousSession.title} » a changé. Voici les nouvelles informations : ${describeSession(session)}`,
        );
    await this.registrationsService.informPromoted(
      session,
      registrations.slice(previousSession.capacity, session.capacity),
    );
    if (session.facilitatorId !== previousSession.facilitatorId) {
      await this.informFacilitator(session, "Vous animez l'atelier");
      await this.informFacilitator(
        previousSession,
        "Vous n'animez plus l'atelier",
      );
    } else if (isMoved(previousSession, details))
      await this.informFacilitator(
        session,
        'Un atelier que vous animez a changé,',
      );
  }

  async cancel(id: string): Promise<void> {
    const { session, registrations } = await this.dataSource.transaction(
      async (manager) => {
        const session = await this.registrationsService.lockSession(
          id,
          manager,
        );
        requireOpen(session);
        await manager.update(
          WorkshopSession,
          { id },
          { cancelledAt: new Date() },
        );
        await this.record("Session d'atelier annulée", session.title, manager);
        return {
          session,
          registrations: await this.registrationsService.findRegistrations(
            id,
            manager,
          ),
        };
      },
    );
    for (const registration of registrations)
      await this.registrationsService.inform(
        registration,
        `Cet atelier est annulé : ${describeSession(session)}`,
      );
    await this.informFacilitator(
      session,
      'Un atelier que vous animez est annulé,',
    );
  }

  addParticipant(
    id: string,
    participant: Participant,
  ): Promise<RegistrationResult> {
    return this.registrationsService.register(
      id,
      participant,
      true,
      (session) => this.requireAccess(session),
    );
  }

  removeParticipant(id: string, registrationId: string): Promise<void> {
    return this.registrationsService.unregister(
      id,
      (registration) => registration.id === registrationId,
      {
        isByAgency: true,
        checkAccess: (session) => this.requireAccess(session),
      },
    );
  }

  /** À partir du jour de l'atelier, pour les personnes qui avaient une place. */
  async recordAttendance(
    id: string,
    registrationId: string,
    attendance: WorkshopAttendance,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const session = await this.registrationsService.lockSession(id, manager);
      this.requireAccess(session);
      if (!isAttendanceOpen(session))
        throw new ConflictException(
          'Attendance is recorded from the day of the workshop',
        );
      const registrations = await this.registrationsService.findRegistrations(
        id,
        manager,
      );
      if (
        !registrations
          .slice(0, session.capacity)
          .some((registration) => registration.id === registrationId)
      )
        throw new NotFoundException();
      await manager.update(
        WorkshopRegistration,
        { id: registrationId },
        { attendance },
      );
    });
  }

  /** Coordonnée masquée, montrée à la demande : la consultation est inscrite au journal. */
  async revealParticipantField(
    id: string,
    registrationId: string,
    field: ParticipantField,
  ): Promise<{ value: string | null }> {
    const registration = await this.dataSource
      .getRepository(WorkshopRegistration)
      .findOne({
        where: { id: registrationId, sessionId: id },
        relations: { session: { facilitator: true } },
      });
    if (!registration) throw new NotFoundException();
    this.requireAccess(registration.session);
    await this.registrationsService.record(
      REVEAL_ACTIONS[field],
      registration,
      registration.session,
      this.dataSource.manager,
    );
    return { value: registration[field] };
  }

  /** Relance écrite à la main, en plus du rappel automatique de la veille. */
  async remindParticipants(
    id: string,
    { recipients, text }: ParticipantReminder,
  ): Promise<{ recipientCount: number }> {
    const chosenRegistrations = await this.dataSource.transaction(
      async (manager) => {
        const session = await this.registrationsService.lockSession(
          id,
          manager,
        );
        this.requireAccess(session);
        requireOpen(session);
        const registrations = (
          await this.registrationsService.findRegistrations(id, manager)
        ).filter(
          (_registration, index) =>
            recipients === 'everyone' ||
            index < session.capacity === (recipients === 'registered'),
        );
        if (registrations.length === 0)
          throw new ConflictException('There is nobody to remind');
        await manager.update(
          WorkshopSession,
          { id },
          {
            lastManualReminder: {
              sentAt: new Date().toISOString(),
              authorName: getFullName(this.viewer),
              recipientCount: registrations.length,
            },
          },
        );
        await this.record(
          `Relance par e-mail (${registrations.length})`,
          session.title,
          manager,
        );
        return registrations;
      },
    );
    for (const registration of chosenRegistrations)
      await this.registrationsService.inform(registration, text);
    return { recipientCount: chosenRegistrations.length };
  }

  /** Agent ou administrateur connecté. */
  private get viewer(): UserAccount {
    return this.authenticationContext.requireUser() as UserAccount;
  }

  private requireAccess({ facilitatorId, facilitator }: WorkshopSession): void {
    const { id, role } = this.viewer;
    if (
      role !== UserRole.Administrator &&
      id !== facilitatorId &&
      id !== facilitator.substituteAccountId
    )
      throw new NotFoundException();
  }

  private requireFuture({ day, startTime }: SessionDetails): void {
    if (`${day} ${startTime}` <= toParisDateTime(new Date()))
      throw new BadRequestException('A workshop session must be in the future');
  }

  private createQuery(): SelectQueryBuilder<WorkshopSession> {
    return this.dataSource
      .getRepository(WorkshopSession)
      .createQueryBuilder('session')
      .innerJoinAndSelect('session.facilitator', 'facilitator');
  }

  private async describe(
    sessions: WorkshopSession[],
    { isForStaff }: { isForStaff: boolean },
  ) {
    const counts = await this.dataSource
      .getRepository(WorkshopRegistration)
      .createQueryBuilder('registration')
      .select('registration.sessionId', 'sessionId')
      .addSelect('COUNT(*)::int', 'personCount')
      .where({ sessionId: In(sessions.map(({ id }) => id)) })
      .groupBy('registration.sessionId')
      .getRawMany<{ sessionId: string; personCount: number }>();
    return sessions.map((session) => {
      const {
        facilitator,
        facilitatorId,
        lastManualReminder,
        cancelledAt,
        ...details
      } = session;
      const personCount =
        counts.find(({ sessionId }) => sessionId === session.id)?.personCount ??
        0;
      return {
        ...details,
        facilitatorName: isForStaff
          ? getFullName(facilitator)
          : getShortName(facilitator),
        isCancelled: cancelledAt !== null,
        isOpen: isOpen(session),
        registeredCount: Math.min(personCount, session.capacity),
        waitingCount: Math.max(0, personCount - session.capacity),
        ...(isForStaff && {
          facilitatorId,
          lastManualReminder,
          isAttendanceOpen: isAttendanceOpen(session),
        }),
      };
    });
  }

  private informFacilitator(
    session: WorkshopSession,
    text: string,
  ): Promise<void> {
    return this.notificationsService.informAgent(session.facilitatorId, {
      kind: NotificationKind.Workshop,
      text: `${text} ${describeSession(session)}`,
      path: '/espace-pro/ateliers',
    });
  }

  private record(
    action: string,
    subject: string,
    manager: EntityManager,
  ): Promise<void> {
    return this.activityLogService.record(
      { type: ActivityType.Workshop, action, subject },
      manager,
    );
  }
}
