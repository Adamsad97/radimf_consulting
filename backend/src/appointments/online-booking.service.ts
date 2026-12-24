import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';
import {
  AvailabilityService,
  type DayRange,
} from '../availability/availability.service.js';
import {
  getDurationInMinutes,
  type Slot,
} from '../availability/time-periods.js';
import { findViolatedConstraint } from '../database/find-violated-constraint.js';
import { listDays, toParisDateTime } from '../date-time/paris-time.js';
import { SettingsService } from '../settings/settings.service.js';
import type { BeneficiaryDetails } from '../user-accounts/read-contact-details.js';
import {
  getFullName,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';
import {
  AppointmentSchedulingService,
  describeSlot,
  requireUpcoming,
} from './appointment-scheduling.service.js';
import {
  Appointment,
  APPOINTMENT_OVERLAP_CONSTRAINT,
} from './appointment.entity.js';
import type {
  OnlineBooking,
  SlotChoice,
  SlotSearch,
  VisitorBooking,
} from './appointments.schemas.js';

export type DaySlots = { day: string; slots: Slot[] };
type PrepareBooking = (
  manager: EntityManager,
) => Promise<{ beneficiary: UserAccount; notes: string }>;

const MAXIMUM_ATTEMPTS = 3;
/** Le créneau vient d'être pris, ou la même personne vient d'être enregistrée par une demande simultanée. */
const RETRYABLE_CONSTRAINTS = [
  APPOINTMENT_OVERLAP_CONSTRAINT,
  'user_accounts_beneficiary_email_unique',
];
const HOUR_IN_MILLISECONDS = 60 * 60 * 1000;

const toOwnAppointment = ({
  id,
  day,
  startTime,
  endTime,
  status,
  serviceOffering,
}: Appointment) => ({
  id,
  day,
  startTime,
  endTime,
  status,
  serviceOffering: { id: serviceOffering.id, title: serviceOffering.title },
});

/** Rendez-vous pris par un visiteur ou un bénéficiaire connecté : confirmés tout de suite, sans choix de l'agent. */
@Injectable()
export class OnlineBookingService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly availabilityService: AvailabilityService,
    private readonly schedulingService: AppointmentSchedulingService,
    private readonly settingsService: SettingsService,
    private readonly userAccountsService: UserAccountsService,
  ) {}

  /** Un créneau est libre dès qu'un agent l'est. */
  async findSlots({
    serviceOfferingId,
    ...range
  }: SlotSearch): Promise<DaySlots[]> {
    const { durationInMinutes } =
      await this.schedulingService.findServiceOffering(serviceOfferingId, true);
    const agents = await this.userAccountsService.findActiveAgents();
    return this.listSlots(
      agents.map(({ id }) => id),
      range,
      durationInMinutes,
    );
  }

  /** La fiche existante est retrouvée par l'adresse e-mail ; rien dans la réponse ne dit si elle existait. */
  async bookForVisitor({
    details,
    ...booking
  }: VisitorBooking): Promise<SlotChoice> {
    await this.book(booking, async (manager) => {
      const beneficiary = await manager.findOneBy(UserAccount, {
        email: details.email,
        role: UserRole.Beneficiary,
      });
      return beneficiary
        ? {
            beneficiary,
            notes: this.addDifferentDetails(
              beneficiary,
              details,
              booking.notes,
            ),
          }
        : {
            beneficiary: await manager.save(
              manager.create(UserAccount, {
                ...details,
                role: UserRole.Beneficiary,
              }),
            ),
            notes: booking.notes,
          };
    });
    return { day: booking.day, startTime: booking.startTime };
  }

  async bookForBeneficiary(
    beneficiary: UserAccount,
    booking: OnlineBooking,
  ): Promise<{ id: string }> {
    return {
      id: await this.book(booking, () =>
        Promise.resolve({ beneficiary, notes: booking.notes }),
      ),
    };
  }

  async findOwn(beneficiaryId: string) {
    const appointments = await this.dataSource.getRepository(Appointment).find({
      where: { beneficiaryId },
      relations: { serviceOffering: true },
      order: { day: 'DESC', startTime: 'DESC' },
    });
    return appointments.map(toOwnAppointment);
  }

  /** Créneaux de l'agent qui assure déjà le rendez-vous. */
  async findSlotsToMove(
    beneficiaryId: string,
    appointmentId: string,
    range: DayRange,
  ): Promise<DaySlots[]> {
    const appointment = await this.findOwnAppointment(
      beneficiaryId,
      appointmentId,
      this.dataSource.manager,
    );
    const isAgentActive = (
      await this.userAccountsService.findActiveAgents()
    ).some(({ id }) => id === appointment.agentId);
    return isAgentActive
      ? this.listSlots(
          [appointment.agentId],
          range,
          getDurationInMinutes(appointment),
          { ignoredAppointmentId: appointmentId },
        )
      : [];
  }

  async move(
    beneficiaryId: string,
    appointmentId: string,
    slot: SlotChoice,
  ): Promise<void> {
    await this.schedulingService.changeAgenda(async (manager) => {
      const appointment = await this.findChangeableAppointment(
        beneficiaryId,
        appointmentId,
        manager,
      );
      await this.userAccountsService.lockActiveAgent(
        appointment.agentId,
        manager,
      );
      const [{ slots } = { slots: [] }] = await this.listSlots(
        [appointment.agentId],
        { firstDay: slot.day, lastDay: slot.day },
        getDurationInMinutes(appointment),
        { manager, ignoredAppointmentId: appointmentId },
      );
      if (
        !slots.some(
          ({ startTime, isAvailable }) =>
            isAvailable && startTime === slot.startTime,
        )
      )
        throw new ConflictException('This slot is not available');
      await this.schedulingService.move(appointment, { slot }, manager);
      await this.schedulingService.record(
        `Rendez-vous déplacé en ligne au ${describeSlot(slot)}`,
        appointment.beneficiary,
        manager,
      );
    });
    await this.schedulingService.notify(appointmentId, 'appointment-change');
  }

  async cancel(
    beneficiaryId: string,
    appointmentId: string,
    reason: string,
  ): Promise<void> {
    await this.schedulingService.changeAgenda(async (manager) =>
      this.schedulingService.cancel(
        await this.findChangeableAppointment(
          beneficiaryId,
          appointmentId,
          manager,
        ),
        reason,
        manager,
      ),
    );
    await this.schedulingService.notify(
      appointmentId,
      'appointment-cancellation',
    );
  }

  /** Si un autre visiteur prend l'agent choisi au même instant, un nouvel essai en trouve un autre. */
  private async book(
    booking: OnlineBooking,
    prepareBooking: PrepareBooking,
  ): Promise<string> {
    const { id: serviceOfferingId, durationInMinutes } =
      await this.schedulingService.findServiceOffering(
        booking.serviceOfferingId,
        true,
      );
    const period = await this.schedulingService.requirePeriodInBookingRange(
      booking,
      durationInMinutes,
    );
    for (let attempt = 1; ; attempt++) {
      try {
        const appointment = await this.dataSource.transaction(
          async (manager) => {
            // Une réservation à la fois pour un même jour : chacune voit celles qui la précèdent et trouve un agent encore libre.
            await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
              `online-booking-${booking.day}`,
            ]);
            const { beneficiary, notes } = await prepareBooking(manager);
            const agentId = await this.chooseAgent(
              beneficiary,
              booking,
              durationInMinutes,
              manager,
            );
            await this.userAccountsService.lockActiveAgent(agentId, manager);
            return this.schedulingService.create(
              {
                agentId,
                beneficiary,
                serviceOfferingId,
                day: booking.day,
                ...period,
                notes,
              },
              'Rendez-vous pris en ligne',
              manager,
            );
          },
        );
        await this.schedulingService.notify(
          appointment.id,
          'appointment-confirmation',
        );
        return appointment.id;
      } catch (error) {
        if (
          !RETRYABLE_CONSTRAINTS.includes(findViolatedConstraint(error) ?? '')
        )
          throw error;
        if (attempt === MAXIMUM_ATTEMPTS)
          throw new ConflictException('This slot is not available');
      }
    }
  }

  /** De préférence l'agent qui suit déjà la personne (ou son suppléant), sinon le moins chargé ce jour-là. */
  private async chooseAgent(
    beneficiary: UserAccount,
    { day, startTime }: SlotChoice,
    durationInMinutes: number,
    manager: EntityManager,
  ): Promise<string> {
    const agents = await this.userAccountsService.findActiveAgents(manager);
    const calendars = await this.availabilityService.loadCalendars(
      agents.map(({ id }) => id),
      { firstDay: day, lastDay: day },
      { manager },
    );
    const freeAgentIds = agents
      .map(({ id }) => id)
      .filter((agentId) =>
        calendars
          .getSlots(agentId, day, durationInMinutes, true)
          .some((slot) => slot.isAvailable && slot.startTime === startTime),
      )
      .sort(
        (first, second) =>
          calendars.countAppointments(first, day) -
          calendars.countAppointments(second, day),
      );
    if (freeAgentIds.length === 0)
      throw new ConflictException('This slot is not available');
    const referentAgent =
      beneficiary.referentAgentId &&
      (await manager.findOneBy(UserAccount, {
        id: beneficiary.referentAgentId,
      }));
    const usualAgentId =
      referentAgent &&
      (referentAgent.status === UserAccountStatus.Suspended
        ? referentAgent.substituteAccountId
        : referentAgent.id);
    return (
      freeAgentIds.find((agentId) => agentId === usualAgentId) ??
      freeAgentIds[0]
    );
  }

  private async listSlots(
    agentIds: string[],
    requestedRange: DayRange,
    durationInMinutes: number,
    options: { manager?: EntityManager; ignoredAppointmentId?: string } = {},
  ): Promise<DaySlots[]> {
    const range = await this.schedulingService.limitToBookingRange(
      requestedRange,
      options.manager,
    );
    if (!range) return [];
    const calendars = await this.availabilityService.loadCalendars(
      agentIds,
      range,
      options,
    );
    return listDays(range.firstDay, range.lastDay).map((day) => {
      const availabilityByTime = new Map<string, boolean>();
      for (const { startTime, isAvailable } of agentIds.flatMap((agentId) =>
        calendars.getSlots(agentId, day, durationInMinutes, true),
      ))
        availabilityByTime.set(
          startTime,
          isAvailable || availabilityByTime.get(startTime) === true,
        );
      const slots = [...availabilityByTime].map(([startTime, isAvailable]) => ({
        startTime,
        isAvailable,
      }));
      return {
        day,
        slots: slots.sort((first, second) =>
          first.startTime.localeCompare(second.startTime),
        ),
      };
    });
  }

  /** Jamais modifiées sans vérification : l'agent voit la différence et corrige la fiche lui-même. */
  private addDifferentDetails(
    beneficiary: UserAccount,
    details: BeneficiaryDetails,
    notes: string,
  ): string {
    const isSamePerson =
      getFullName(beneficiary) === getFullName(details) &&
      beneficiary.phoneNumber === details.phoneNumber;
    return isSamePerson
      ? notes
      : `Coordonnées saisies en ligne : ${getFullName(details)}, ${details.phoneNumber}\n${notes}`.trim();
  }

  private async findOwnAppointment(
    beneficiaryId: string,
    id: string,
    manager: EntityManager,
  ): Promise<Appointment> {
    const appointment = await manager.findOne(Appointment, {
      where: { id, beneficiaryId },
      relations: { beneficiary: true },
    });
    if (!appointment) throw new NotFoundException();
    return appointment;
  }

  private async findChangeableAppointment(
    beneficiaryId: string,
    id: string,
    manager: EntityManager,
  ): Promise<Appointment> {
    await manager.findOne(Appointment, {
      where: { id, beneficiaryId },
      lock: { mode: 'pessimistic_write' },
    });
    const appointment = await this.findOwnAppointment(
      beneficiaryId,
      id,
      manager,
    );
    requireUpcoming(appointment);
    const { appointmentChangeDeadlineInHours } =
      await this.settingsService.getValue('time-limits', manager);
    const deadline = toParisDateTime(
      new Date(
        Date.now() + appointmentChangeDeadlineInHours * HOUR_IN_MILLISECONDS,
      ),
    );
    if (`${appointment.day} ${appointment.startTime}` < deadline)
      throw new ConflictException('Too late to change this appointment online');
    return appointment;
  }
}
