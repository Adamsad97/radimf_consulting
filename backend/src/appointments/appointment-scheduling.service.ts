import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Mailer } from '@nestjs/mail';
import { InjectDataSource } from '@nestjs/typeorm';
import { IsNull, type DataSource, type EntityManager } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import {
  AvailabilityService,
  type DayRange,
} from '../availability/availability.service.js';
import {
  createPeriod,
  getDurationInMinutes,
  type TimePeriod,
} from '../availability/time-periods.js';
import { findViolatedConstraint } from '../database/find-violated-constraint.js';
import {
  addDays,
  formatLongDay,
  formatTime,
  toParisDateTime,
} from '../date-time/paris-time.js';
import { MessageTemplatesService } from '../message-templates/message-templates.service.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { ServiceOffering } from '../service-offerings/service-offering.entity.js';
import {
  getFullName,
  UserAccount,
} from '../user-accounts/user-account.entity.js';
import {
  Appointment,
  APPOINTMENT_OVERLAP_CONSTRAINT,
  AppointmentStatus,
} from './appointment.entity.js';
import type { SlotChoice } from './appointments.schemas.js';

type NewAppointment = Pick<
  Appointment,
  'agentId' | 'serviceOfferingId' | 'day' | 'startTime' | 'endTime' | 'notes'
> & { beneficiary: UserAccount };

/** L'heure s'accorde avec celle des tâches automatiques (scheduled-tasks). */
const REMINDER_TIME = '10:00';
const NOTIFICATIONS = {
  'appointment-confirmation': {
    beneficiary: 'Rendez-vous confirmé',
    agent: 'Nouveau rendez-vous',
  },
  'appointment-reminder': {
    beneficiary: 'Rappel de votre rendez-vous',
    agent: null,
  },
  'appointment-change': {
    beneficiary: 'Rendez-vous déplacé',
    agent: 'Rendez-vous déplacé',
  },
  'appointment-cancellation': {
    beneficiary: 'Rendez-vous annulé',
    agent: 'Rendez-vous annulé',
  },
};

/** « Maintenant » à l'heure de l'agence, comparable à `day + start_time`. */
export const PARIS_NOW = `now() AT TIME ZONE 'Europe/Paris'`;
const SLOT_TAKEN_MESSAGE = 'This slot is not available';

export const hasStarted = ({ day, startTime }: SlotChoice): boolean =>
  `${day} ${startTime}` <= toParisDateTime(new Date());
export const describeSlot = ({ day, startTime }: SlotChoice): string =>
  `${formatLongDay(day)} à ${formatTime(startTime)}`;

/** Pris ou déplacé après l'heure du rappel : le message de confirmation suffit. */
const isReminderAhead = (day: string): boolean =>
  toParisDateTime(new Date()) < `${addDays(day, -1)} ${REMINDER_TIME}`;

export function requireUpcoming({ status, ...appointment }: Appointment): void {
  if (status !== AppointmentStatus.Confirmed || hasStarted(appointment))
    throw new ConflictException('This appointment can no longer be changed');
}

/** Règles et opérations communes aux réservations en ligne et à l'agenda du personnel. */
@Injectable()
export class AppointmentSchedulingService {
  private readonly logger = new Logger(AppointmentSchedulingService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly availabilityService: AvailabilityService,
    private readonly activityLogService: ActivityLogService,
    private readonly messageTemplatesService: MessageTemplatesService,
    private readonly mailer: Mailer,
    private readonly notificationsService: NotificationsService,
  ) {}

  /** Deux personnes choisissent le même créneau au même instant : la base refuse la seconde, qui reçoit une réponse 409. */
  async changeAgenda<Result>(
    change: (manager: EntityManager) => Promise<Result>,
  ): Promise<Result> {
    try {
      return await this.dataSource.transaction(change);
    } catch (error) {
      if (findViolatedConstraint(error) === APPOINTMENT_OVERLAP_CONSTRAINT)
        throw new ConflictException(SLOT_TAKEN_MESSAGE);
      throw error;
    }
  }

  async findServiceOffering(
    id: string,
    isOnline: boolean,
  ): Promise<ServiceOffering> {
    const serviceOffering = await this.dataSource
      .getRepository(ServiceOffering)
      .findOneBy({
        id,
        archivedAt: IsNull(),
        ...(isOnline && { isBookableOnline: true }),
      });
    if (!serviceOffering)
      throw new NotFoundException('Unknown service offering');
    return serviceOffering;
  }

  /** Partie de la période demandée où l'on peut réserver ; null si aucune. */
  async limitToBookingRange(
    { firstDay, lastDay }: DayRange,
    manager?: EntityManager,
  ): Promise<DayRange | null> {
    const bookingRange =
      await this.availabilityService.getBookingRange(manager);
    const range = {
      firstDay:
        firstDay > bookingRange.firstDay ? firstDay : bookingRange.firstDay,
      lastDay: lastDay < bookingRange.lastDay ? lastDay : bookingRange.lastDay,
    };
    return range.firstDay <= range.lastDay ? range : null;
  }

  async requirePeriodInBookingRange(
    { day, startTime }: SlotChoice,
    durationInMinutes: number,
    manager?: EntityManager,
  ): Promise<TimePeriod> {
    const period = createPeriod(startTime, durationInMinutes);
    if (
      !period ||
      !(await this.limitToBookingRange(
        { firstDay: day, lastDay: day },
        manager,
      ))
    )
      throw new ConflictException(SLOT_TAKEN_MESSAGE);
    return period;
  }

  async isAgentFree(
    agentId: string,
    day: string,
    period: TimePeriod,
    manager: EntityManager,
    ignoredAppointmentId?: string,
  ): Promise<boolean> {
    const calendars = await this.availabilityService.loadCalendars(
      [agentId],
      { firstDay: day, lastDay: day },
      { manager, ignoredAppointmentId },
    );
    return calendars.isFree(agentId, day, period);
  }

  async requireFreeAgent(
    ...[agentId, day, period, manager, ignoredAppointmentId]: Parameters<
      AppointmentSchedulingService['isAgentFree']
    >
  ): Promise<void> {
    if (
      !(await this.isAgentFree(
        agentId,
        day,
        period,
        manager,
        ignoredAppointmentId,
      ))
    )
      throw new ConflictException(SLOT_TAKEN_MESSAGE);
  }

  /** Une personne encore sans agent est désormais suivie par celui de son rendez-vous. */
  async create(
    { beneficiary, ...details }: NewAppointment,
    action: string,
    manager: EntityManager,
  ): Promise<Appointment> {
    const appointment = await manager.save(
      manager.create(Appointment, {
        ...details,
        beneficiaryId: beneficiary.id,
        isReminderPending: isReminderAhead(details.day),
      }),
    );
    await manager.update(
      UserAccount,
      { id: beneficiary.id, referentAgentId: IsNull() },
      { referentAgentId: details.agentId },
    );
    await this.record(
      `${action} : ${describeSlot(details)}`,
      beneficiary,
      manager,
    );
    return appointment;
  }

  /** Nouveau créneau chez le même agent, ou chez un autre (`agentId`). Sans créneau, l'horaire ne change pas. */
  async move(
    appointment: Appointment,
    {
      agentId = appointment.agentId,
      slot,
    }: { agentId?: string; slot?: SlotChoice },
    manager: EntityManager,
  ): Promise<void> {
    const period = slot
      ? await this.requirePeriodInBookingRange(
          slot,
          getDurationInMinutes(appointment),
          manager,
        )
      : appointment;
    const day = slot?.day ?? appointment.day;
    await this.requireFreeAgent(agentId, day, period, manager, appointment.id);
    await manager.update(
      Appointment,
      { id: appointment.id },
      {
        agentId,
        day,
        startTime: period.startTime,
        endTime: period.endTime,
        ...(slot && { isReminderPending: isReminderAhead(day) }),
        ...(agentId !== appointment.agentId && { replacedAgentId: null }),
      },
    );
  }

  async cancel(
    appointment: Appointment,
    reason: string,
    manager: EntityManager,
  ): Promise<void> {
    await manager.update(
      Appointment,
      { id: appointment.id },
      {
        status: AppointmentStatus.Cancelled,
        cancellationReason: reason || null,
      },
    );
    await this.record(
      `Rendez-vous du ${describeSlot(appointment)} annulé${reason ? ` (${reason})` : ''}`,
      appointment.beneficiary,
      manager,
    );
  }

  record(
    action: string,
    beneficiary: UserAccount,
    manager: EntityManager,
  ): Promise<void> {
    return this.activityLogService.record(
      {
        type: ActivityType.Appointment,
        action,
        subject: getFullName(beneficiary),
      },
      manager,
    );
  }

  /** Prévient la personne (espace et e-mail) et l'agent. Un envoi en échec n'annule pas le rendez-vous. */
  async notify(
    appointmentId: string,
    template: keyof typeof NOTIFICATIONS,
  ): Promise<void> {
    try {
      const { agentId, beneficiary, serviceOffering, day, startTime } =
        await this.dataSource.getRepository(Appointment).findOneOrFail({
          where: { id: appointmentId },
          relations: { beneficiary: true, serviceOffering: true },
        });
      const labels = NOTIFICATIONS[template];
      const slot = describeSlot({ day, startTime });
      await this.notificationsService.informBeneficiary(beneficiary, {
        kind: NotificationKind.Appointment,
        text: `${labels.beneficiary} : ${slot}.`,
        path: '/espace-beneficiaire/rendez-vous',
      });
      if (labels.agent)
        await this.informAgent(
          appointmentId,
          agentId,
          `${labels.agent} : ${getFullName(beneficiary)}, ${slot}.`,
        );
      if (!beneficiary.email) return;
      const email = await this.messageTemplatesService.render(template, {
        prénom: beneficiary.firstName,
        date: formatLongDay(day),
        heure: formatTime(startTime),
        prestation: serviceOffering.title,
      });
      await this.mailer.send({ to: beneficiary.email, ...email });
    } catch (error) {
      this.logger.error(
        `Email about appointment ${appointmentId} not sent`,
        error,
      );
    }
  }

  informAgent(
    appointmentId: string,
    agentId: string,
    text: string,
  ): Promise<void> {
    return this.notificationsService.informAgent(agentId, {
      kind: NotificationKind.Appointment,
      text,
      path: `/espace-pro/agendas?rdv=${appointmentId}`,
    });
  }
}
