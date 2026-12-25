import { AuthenticationContext } from '@nestjs/authentication';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';
import {
  AvailabilityService,
  type DayRange,
} from '../availability/availability.service.js';
import { getDurationInMinutes } from '../availability/time-periods.js';
import { BeneficiariesService } from '../beneficiaries/beneficiaries.service.js';
import { listDays } from '../date-time/paris-time.js';
import {
  maskEmail,
  maskPhoneNumber,
} from '../user-accounts/account-identifiers.js';
import {
  AgentPermission,
  getFullName,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';
import {
  AppointmentSchedulingService,
  describeSlot,
  hasStarted,
  requireUpcoming,
} from './appointment-scheduling.service.js';
import { Appointment, AppointmentStatus } from './appointment.entity.js';
import type {
  AppointmentReassignment,
  Attendance,
  NewAppointment,
  SlotChoice,
  StaffBooking,
  StaffSlotSearch,
} from './appointments.schemas.js';
import type { DaySlots } from './online-booking.service.js';

/**
 * Agenda du personnel. Un agent gère le sien et celui d'un collègue suspendu qu'il remplace ;
 * les autres seulement s'il en a la permission. Un administrateur intervient sur tous.
 */
@Injectable()
export class AppointmentsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly authenticationContext: AuthenticationContext,
    private readonly availabilityService: AvailabilityService,
    private readonly beneficiariesService: BeneficiariesService,
    private readonly schedulingService: AppointmentSchedulingService,
    private readonly userAccountsService: UserAccountsService,
  ) {}

  /** Sans `agentId` : l'agenda de l'agent connecté, ou tous pour un administrateur. */
  async findAgenda({
    firstDay,
    lastDay,
    agentId,
  }: DayRange & { agentId?: string }) {
    const query = this.createAccessibleQuery(this.dataSource.manager)
      .andWhere('appointment.day BETWEEN :firstDay AND :lastDay', {
        firstDay,
        lastDay,
      })
      .orderBy('appointment.day')
      .addOrderBy('appointment.startTime');
    if (agentId) query.andWhere('appointment.agentId = :agentId', { agentId });
    else if (this.viewer.role === UserRole.Agent) this.limitToOwnAgenda(query);
    return this.toResponses(await query.getMany());
  }

  /** Rendez-vous ouvert depuis une notification ou le tableau de bord. */
  async findOne(id: string) {
    const [appointment] = await this.toResponses([
      await this.findAccessible(id, this.dataSource.manager),
    ]);
    return appointment;
  }

  /** Collègues à qui programmer ou confier un rendez-vous. */
  async findAgents() {
    return (await this.userAccountsService.findActiveAgents()).map(
      ({ id, firstName, lastName }) => ({ id, firstName, lastName }),
    );
  }

  async findSlots({
    firstDay,
    lastDay,
    agentId,
    ...search
  }: StaffSlotSearch): Promise<DaySlots[]> {
    const appointment =
      'appointmentId' in search
        ? await this.findAccessible(
            search.appointmentId,
            this.dataSource.manager,
          )
        : null;
    const durationInMinutes = appointment
      ? getDurationInMinutes(appointment)
      : (
          await this.schedulingService.findServiceOffering(
            (search as { serviceOfferingId: string }).serviceOfferingId,
            false,
          )
        ).durationInMinutes;
    const range = await this.schedulingService.limitToBookingRange({
      firstDay,
      lastDay,
    });
    if (!range) return [];
    const slotsAgentId = agentId ?? appointment?.agentId ?? this.viewer.id;
    const calendars = await this.availabilityService.loadCalendars(
      [slotsAgentId],
      range,
      { ignoredAppointmentId: appointment?.id },
    );
    return listDays(range.firstDay, range.lastDay).map((day) => ({
      day,
      slots: calendars.getSlots(slotsAgentId, day, durationInMinutes, false),
    }));
  }

  async book({
    agentId = this.viewer.id,
    ...booking
  }: StaffBooking): Promise<{ id: string }> {
    if (agentId !== this.viewer.id && !this.canManageOtherAgendas())
      throw new ForbiddenException();
    const { id } = await this.schedulingService.changeAgenda(async (manager) =>
      this.schedule(
        booking,
        await this.userAccountsService.lockActiveAgent(agentId, manager),
        manager,
      ),
    );
    await this.schedulingService.notify(id, 'appointment-confirmation');
    return { id };
  }

  /** Rendez-vous chez un agent actif, déjà verrouillé. La personne est à prévenir une fois la transaction terminée. */
  async schedule(
    {
      beneficiaryId,
      serviceOfferingId,
      notes = '',
      ...slot
    }: NewAppointment & { notes?: string },
    agent: UserAccount,
    manager: EntityManager,
  ): Promise<Appointment> {
    const { durationInMinutes } =
      await this.schedulingService.findServiceOffering(
        serviceOfferingId,
        false,
        manager,
      );
    const period = await this.schedulingService.requirePeriodInBookingRange(
      slot,
      durationInMinutes,
      manager,
    );
    const beneficiary = await this.beneficiariesService.findAccessible(
      beneficiaryId,
      manager,
    );
    await this.schedulingService.requireFreeAgent(
      agent.id,
      slot.day,
      period,
      manager,
    );
    return this.schedulingService.create(
      {
        agentId: agent.id,
        beneficiary,
        serviceOfferingId,
        day: slot.day,
        ...period,
        notes,
      },
      `Rendez-vous programmé avec ${getFullName(agent)}`,
      manager,
    );
  }

  async move(id: string, slot: SlotChoice): Promise<void> {
    await this.schedulingService.changeAgenda(async (manager) => {
      const appointment = await this.findUpcoming(id, manager);
      await this.schedulingService.move(appointment, { slot }, manager);
      await this.schedulingService.record(
        `Rendez-vous du ${describeSlot(appointment)} déplacé au ${describeSlot(slot)}`,
        appointment.beneficiary,
        manager,
      );
    });
    await this.schedulingService.notify(id, 'appointment-change');
  }

  /** L'e-mail n'annonce que l'horaire : il part seulement si celui-ci change. */
  async reassign(
    id: string,
    { agentId, slot }: AppointmentReassignment,
  ): Promise<void> {
    if (
      this.viewer.role === UserRole.Agent &&
      !this.viewer.agentPermissions.includes(
        AgentPermission.ReassignAppointments,
      )
    )
      throw new ForbiddenException();
    const { beneficiary, ...appointment } =
      await this.schedulingService.changeAgenda(async (manager) => {
        const agent = await this.userAccountsService.lockActiveAgent(
          agentId,
          manager,
        );
        const appointment = await this.findUpcoming(id, manager);
        if (appointment.agentId === agentId)
          throw new ConflictException('This agent already has the appointment');
        await this.schedulingService.move(
          appointment,
          { agentId, slot },
          manager,
        );
        await this.schedulingService.record(
          `Rendez-vous du ${describeSlot(slot ?? appointment)} réaffecté à ${getFullName(agent)} (auparavant : ${getFullName(appointment.agent)})`,
          appointment.beneficiary,
          manager,
        );
        return appointment;
      });
    if (slot) await this.schedulingService.notify(id, 'appointment-change');
    else
      await this.schedulingService.informAgent(
        id,
        agentId,
        `Rendez-vous qui vous est confié : ${getFullName(beneficiary)}, ${describeSlot(appointment)}.`,
      );
  }

  async cancel(id: string, reason: string): Promise<void> {
    await this.schedulingService.changeAgenda(async (manager) =>
      this.schedulingService.cancel(
        await this.findUpcoming(id, manager),
        reason,
        manager,
      ),
    );
    await this.schedulingService.notify(id, 'appointment-cancellation');
  }

  /** Une fois l'heure passée : la personne est venue, ou non. */
  async recordAttendance(id: string, status: Attendance): Promise<void> {
    await this.schedulingService.changeAgenda(async (manager) => {
      const appointment = await this.findAccessible(id, manager);
      if (
        appointment.status !== AppointmentStatus.Confirmed ||
        !hasStarted(appointment)
      )
        throw new ConflictException(
          'Only a confirmed appointment that has started can be marked',
        );
      await manager.update(Appointment, { id }, { status });
      await this.schedulingService.record(
        `Rendez-vous du ${describeSlot(appointment)} marqué « ${status === AppointmentStatus.Completed ? 'effectué' : 'absent'} »`,
        appointment.beneficiary,
        manager,
      );
    });
  }

  private async toResponses(appointments: Appointment[]) {
    const latestReferences =
      await this.beneficiariesService.findLatestReferences(
        appointments.map(({ beneficiaryId }) => beneficiaryId),
      );
    return appointments.map((appointment) => ({
      ...this.toResponse(appointment),
      latestCaseFileReference:
        latestReferences.get(appointment.beneficiaryId) ?? null,
    }));
  }

  toResponse({
    beneficiary,
    agent,
    serviceOffering,
    ...appointment
  }: Appointment) {
    const { id, day, startTime, endTime, status, notes, cancellationReason } =
      appointment;
    const { email, phoneNumber } = beneficiary;
    const areContactDetailsMasked = this.viewer.role === UserRole.Administrator;
    return {
      id,
      day,
      startTime,
      endTime,
      status,
      notes,
      cancellationReason,
      serviceOffering: { id: serviceOffering.id, title: serviceOffering.title },
      agent: {
        id: agent.id,
        firstName: agent.firstName,
        lastName: agent.lastName,
      },
      beneficiary: {
        id: beneficiary.id,
        firstName: beneficiary.firstName,
        lastName: beneficiary.lastName,
        email: areContactDetailsMasked && email ? maskEmail(email) : email,
        phoneNumber:
          areContactDetailsMasked && phoneNumber
            ? maskPhoneNumber(phoneNumber)
            : phoneNumber,
        hasAccount: beneficiary.status !== UserAccountStatus.Invited,
      },
    };
  }

  private get viewer(): UserAccount {
    return this.authenticationContext.requireUser() as UserAccount;
  }

  private canManageOtherAgendas(): boolean {
    return (
      this.viewer.role === UserRole.Administrator ||
      this.viewer.agentPermissions.includes(AgentPermission.ManageOtherAgendas)
    );
  }

  private createAccessibleQuery(
    manager: EntityManager,
  ): SelectQueryBuilder<Appointment> {
    const query = manager
      .createQueryBuilder(Appointment, 'appointment')
      .innerJoinAndSelect('appointment.beneficiary', 'beneficiary')
      .innerJoinAndSelect('appointment.agent', 'agent')
      .innerJoinAndSelect('appointment.serviceOffering', 'serviceOffering')
      .where('TRUE');
    return this.canManageOtherAgendas() ? query : this.limitToOwnAgenda(query);
  }

  private limitToOwnAgenda(
    query: SelectQueryBuilder<Appointment>,
  ): SelectQueryBuilder<Appointment> {
    return query.andWhere(
      '(appointment.agentId = :viewerId OR agent.substituteAccountId = :viewerId)',
      { viewerId: this.viewer.id },
    );
  }

  private async findAccessible(
    id: string,
    manager: EntityManager,
  ): Promise<Appointment> {
    const query = this.createAccessibleQuery(manager).andWhere(
      'appointment.id = :id',
      { id },
    );
    if (manager.queryRunner?.isTransactionActive)
      query.setLock('pessimistic_write', undefined, ['appointment']);
    const appointment = await query.getOne();
    if (!appointment) throw new NotFoundException();
    return appointment;
  }

  private async findUpcoming(
    id: string,
    manager: EntityManager,
  ): Promise<Appointment> {
    const appointment = await this.findAccessible(id, manager);
    requireUpcoming(appointment);
    return appointment;
  }
}
