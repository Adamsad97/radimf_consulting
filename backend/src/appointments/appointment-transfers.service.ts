import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  type DataSource,
  type EntityManager,
  type SelectQueryBuilder,
} from 'typeorm';
import { AvailabilityService } from '../availability/availability.service.js';
import { BeneficiariesService } from '../beneficiaries/beneficiaries.service.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  getFullName,
  getShortName,
  UserAccount,
  UserAccountStatus,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';
import {
  AppointmentSchedulingService,
  describeSlot,
  PARIS_NOW,
} from './appointment-scheduling.service.js';
import { Appointment, AppointmentStatus } from './appointment.entity.js';
import type { Reassignment, TransferPreview } from './appointments.schemas.js';
import { AppointmentsService } from './appointments.service.js';

export type SuspensionTransfer = {
  transferredAppointmentCount: number;
  /** Suppléant déjà pris ou absent : rendez-vous à replacer à la main. */
  remainingAppointmentCount: number;
};

/** Rendez-vous qui suivent un changement d'agent : réaffectation de bénéficiaires, suspension, réactivation, départ. */
@Injectable()
export class AppointmentTransfersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly availabilityService: AvailabilityService,
    private readonly appointmentsService: AppointmentsService,
    private readonly beneficiariesService: BeneficiariesService,
    private readonly notificationsService: NotificationsService,
    private readonly schedulingService: AppointmentSchedulingService,
    private readonly userAccountsService: UserAccountsService,
  ) {}

  /** Rendez-vous à venir de ces personnes avec leur agent actuel ; `isSlotFree` : le nouvel agent est libre au même moment. */
  async preview({ beneficiaryIds, agentId }: TransferPreview) {
    const appointments = await this.createReferentAppointmentsQuery(
      beneficiaryIds,
      this.dataSource.manager,
    )
      .andWhere('appointment.agentId <> :agentId', { agentId })
      .getMany();
    const calendars = await this.loadCalendars(
      agentId,
      appointments,
      this.dataSource.manager,
    );
    return appointments.map((appointment) => ({
      ...this.appointmentsService.toResponse(appointment),
      isSlotFree:
        calendars?.isFree(agentId, appointment.day, appointment) ?? false,
    }));
  }

  /** Bénéficiaires et rendez-vous changent d'agent ensemble : si un créneau vient d'être pris, rien ne change. */
  async reassign({
    beneficiaryIds,
    agentId,
    transfers,
    newAppointments,
  }: Reassignment): Promise<void> {
    const { newAgent, reassignedBeneficiaries, newAppointmentIds } =
      await this.schedulingService.changeAgenda(async (manager) => {
        const agent = await this.userAccountsService.lockActiveAgent(
          agentId,
          manager,
        );
        const appointments = await this.createReferentAppointmentsQuery(
          beneficiaryIds,
          manager,
        )
          .setLock('pessimistic_write', undefined, ['appointment'])
          .getMany();
        const changedBeneficiaries = await this.beneficiariesService.reassign(
          beneficiaryIds,
          agent,
          manager,
        );
        for (const { appointmentId, slot } of transfers) {
          const appointment = appointments.find(
            ({ id }) => id === appointmentId,
          );
          if (!appointment || appointment.agentId === agentId)
            throw new ConflictException('Unknown appointment to transfer');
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
        }
        const isAppointmentForgotten = appointments.some(
          ({ id, agent: currentAgent }) =>
            currentAgent.status === UserAccountStatus.Deactivated &&
            !transfers.some(({ appointmentId }) => appointmentId === id),
        );
        if (isAppointmentForgotten)
          throw new ConflictException(
            'The appointments of an agent who left must be transferred too',
          );
        const createdAppointmentIds: string[] = [];
        for (const newAppointment of newAppointments)
          createdAppointmentIds.push(
            (
              await this.appointmentsService.schedule(
                newAppointment,
                agent,
                manager,
              )
            ).id,
          );
        return {
          newAgent: agent,
          reassignedBeneficiaries: changedBeneficiaries,
          newAppointmentIds: createdAppointmentIds,
        };
      });
    await this.informOfReassignment(newAgent, reassignedBeneficiaries);
    for (const { appointmentId, slot } of transfers)
      if (slot)
        await this.schedulingService.notify(
          appointmentId,
          'appointment-change',
        );
    for (const appointmentId of newAppointmentIds)
      await this.schedulingService.notify(
        appointmentId,
        'appointment-confirmation',
      );
  }

  private async informOfReassignment(
    newAgent: UserAccount,
    beneficiaries: UserAccount[],
  ): Promise<void> {
    if (beneficiaries.length === 0) return;
    for (const beneficiary of beneficiaries)
      await this.notificationsService.informBeneficiary(beneficiary, {
        kind: NotificationKind.Assignment,
        text: `Votre accompagnement est désormais suivi par ${getShortName(newAgent)}`,
        path: '/espace-beneficiaire',
        isEmailed: true,
      });
    const describePeople = (people: UserAccount[]) =>
      people.length === 1
        ? getFullName(people[0])
        : `${people.length} bénéficiaires`;
    const assignment = {
      kind: NotificationKind.Assignment,
      path: '/espace-pro/beneficiaires',
    };
    await this.notificationsService.informAgent(newAgent.id, {
      ...assignment,
      text: `Vous suivez désormais ${describePeople(beneficiaries)}.`,
    });
    for (const previousAgentId of new Set(
      beneficiaries.map(({ referentAgentId }) => referentAgentId),
    ))
      if (previousAgentId)
        await this.notificationsService.informAgent(previousAgentId, {
          ...assignment,
          text: `${getFullName(newAgent)} suit désormais ${describePeople(beneficiaries.filter(({ referentAgentId }) => referentAgentId === previousAgentId))}.`,
        });
  }

  /** Suspension : les rendez-vous à venir passent au suppléant, au même créneau quand il est libre. */
  async transferToSubstitute(
    agentId: string,
    substituteId: string,
    manager: EntityManager,
  ): Promise<SuspensionTransfer> {
    const appointments = await this.createUpcomingQuery(manager)
      .andWhere(
        '(appointment.agentId = :agentId OR appointment.replacedAgentId = :agentId)',
        { agentId },
      )
      .andWhere('appointment.agentId <> :substituteId', { substituteId })
      .getMany();
    const transferredAppointmentCount = await this.moveWhenFree(
      appointments,
      substituteId,
      manager,
      ({ replacedAgentId }) => replacedAgentId ?? agentId,
    );
    return {
      transferredAppointmentCount,
      remainingAppointmentCount:
        appointments.length - transferredAppointmentCount,
    };
  }

  /** Réactivation : l'agent retrouve ses rendez-vous à venir ; le suppléant garde ceux dont le créneau n'est plus libre. */
  async returnToAgent(agentId: string, manager: EntityManager): Promise<void> {
    const appointments = await this.createUpcomingQuery(manager)
      .andWhere('appointment.replacedAgentId = :agentId', { agentId })
      .getMany();
    await this.moveWhenFree(appointments, agentId, manager, () => null);
    await this.forgetReplacement(agentId, manager);
  }

  /** Départ définitif : les rendez-vous assurés par un suppléant ne reviendront pas à cet agent. */
  async forgetReplacement(
    replacedAgentId: string,
    manager: EntityManager,
  ): Promise<void> {
    await manager.update(
      Appointment,
      { replacedAgentId },
      { replacedAgentId: null },
    );
  }

  private async moveWhenFree(
    appointments: Appointment[],
    agentId: string,
    manager: EntityManager,
    getReplacedAgentId: (appointment: Appointment) => string | null,
  ): Promise<number> {
    const calendars = await this.loadCalendars(agentId, appointments, manager);
    const movableAppointments = appointments.filter((appointment) =>
      calendars?.isFree(agentId, appointment.day, appointment),
    );
    for (const appointment of movableAppointments)
      await manager.update(
        Appointment,
        { id: appointment.id },
        { agentId, replacedAgentId: getReplacedAgentId(appointment) },
      );
    return movableAppointments.length;
  }

  private async loadCalendars(
    agentId: string,
    appointments: Appointment[],
    manager: EntityManager,
  ) {
    const days = appointments.map(({ day }) => day).sort();
    return days.length > 0
      ? this.availabilityService.loadCalendars(
          [agentId],
          { firstDay: days[0], lastDay: days[days.length - 1] },
          { manager },
        )
      : null;
  }

  private createUpcomingQuery(
    manager: EntityManager,
  ): SelectQueryBuilder<Appointment> {
    return manager
      .createQueryBuilder(Appointment, 'appointment')
      .where('appointment.status = :confirmedStatus', {
        confirmedStatus: AppointmentStatus.Confirmed,
      })
      .andWhere(`appointment.day + appointment.startTime > ${PARIS_NOW}`)
      .orderBy('appointment.day')
      .addOrderBy('appointment.startTime');
  }

  /** Un rendez-vous avec un autre agent que le référent (ou son suppléant) n'est pas concerné. */
  private createReferentAppointmentsQuery(
    beneficiaryIds: string[],
    manager: EntityManager,
  ): SelectQueryBuilder<Appointment> {
    return this.createUpcomingQuery(manager)
      .innerJoinAndSelect('appointment.beneficiary', 'beneficiary')
      .innerJoinAndSelect('appointment.agent', 'agent')
      .innerJoinAndSelect('appointment.serviceOffering', 'serviceOffering')
      .andWhere('beneficiary.id IN (:...beneficiaryIds)', { beneficiaryIds })
      .andWhere(
        'beneficiary.referentAgentId IN (appointment.agentId, appointment.replacedAgentId)',
      );
  }
}
