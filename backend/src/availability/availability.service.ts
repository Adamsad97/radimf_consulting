import { AuthenticationContext } from '@nestjs/authentication';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  Between,
  In,
  LessThanOrEqual,
  MoreThanOrEqual,
  Not,
  type DataSource,
  type EntityTarget,
} from 'typeorm';
import {
  Appointment,
  AppointmentStatus,
} from '../appointments/appointment.entity.js';
import { Closure } from '../closures/closure.entity.js';
import { addDays, addMonths, getParisToday } from '../date-time/paris-time.js';
import { SettingsService } from '../settings/settings.service.js';
import { Absence } from './absence.entity.js';
import { AgentCalendars } from './agent-calendars.js';
import { BlockedSlot } from './blocked-slot.entity.js';
import type { WeekDay } from './time-periods.js';
import { WorkWeek } from './work-week.entity.js';

export type DayRange = { firstDay: string; lastDay: string };
export type NewAbsence = DayRange & { reason: string };
export type NewBlockedSlot = Pick<
  BlockedSlot,
  'day' | 'startTime' | 'endTime' | 'reason'
>;

@Injectable()
export class AvailabilityService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly authenticationContext: AuthenticationContext,
    private readonly settingsService: SettingsService,
  ) {}

  /** Disponibilités de l'agent connecté ; les absences et créneaux bloqués passés ne sont plus utiles. */
  async findOwn() {
    const agentId = this.agentId;
    const isUpcoming = MoreThanOrEqual(getParisToday());
    const [days, absences, blockedSlots] = await Promise.all([
      this.findWeek(agentId),
      this.dataSource.getRepository(Absence).find({
        where: { agentId, lastDay: isUpcoming },
        order: { firstDay: 'ASC' },
      }),
      this.dataSource.getRepository(BlockedSlot).find({
        where: { agentId, day: isUpcoming },
        order: { day: 'ASC', startTime: 'ASC' },
      }),
    ]);
    return { days, absences, blockedSlots };
  }

  async findWeek(agentId: string): Promise<WeekDay[]> {
    const workWeek = await this.dataSource
      .getRepository(WorkWeek)
      .findOneBy({ agentId });
    return (
      workWeek?.days ??
      (await this.settingsService.getValue('opening-hours')).days
    );
  }

  async saveWeek(days: WeekDay[]): Promise<void> {
    await this.dataSource
      .getRepository(WorkWeek)
      .upsert({ agentId: this.agentId, days }, ['agentId']);
  }

  async addAbsence(newAbsence: NewAbsence): Promise<{ id: string }> {
    const { id } = await this.dataSource
      .getRepository(Absence)
      .save({ ...newAbsence, agentId: this.agentId });
    return { id };
  }

  async blockSlot(newBlockedSlot: NewBlockedSlot): Promise<{ id: string }> {
    const { id } = await this.dataSource
      .getRepository(BlockedSlot)
      .save({ ...newBlockedSlot, agentId: this.agentId });
    return { id };
  }

  removeAbsence(id: string): Promise<void> {
    return this.remove(Absence, id);
  }

  unblockSlot(id: string): Promise<void> {
    return this.remove(BlockedSlot, id);
  }

  /** Du lendemain jusqu'au délai de réservation fixé par l'administrateur. */
  async getBookingRange(manager = this.dataSource.manager): Promise<DayRange> {
    const { bookingHorizonInMonths } = await this.settingsService.getValue(
      'time-limits',
      manager,
    );
    const today = getParisToday();
    return {
      firstDay: addDays(today, 1),
      lastDay: addMonths(today, bookingHorizonInMonths),
    };
  }

  /** `ignoredAppointmentId` : rendez-vous à déplacer, dont le créneau actuel ne compte pas comme pris. */
  async loadCalendars(
    agentIds: string[],
    { firstDay, lastDay }: DayRange,
    {
      manager = this.dataSource.manager,
      ignoredAppointmentId,
    }: { manager?: DataSource['manager']; ignoredAppointmentId?: string } = {},
  ): Promise<AgentCalendars> {
    const agentId = In(agentIds);
    const touchesRange = {
      firstDay: LessThanOrEqual(lastDay),
      lastDay: MoreThanOrEqual(firstDay),
    };
    const day = Between(firstDay, lastDay);
    const openingHours = await this.settingsService.getValue(
      'opening-hours',
      manager,
    );
    const workWeeks = await manager.findBy(WorkWeek, { agentId });
    return new AgentCalendars({
      openingDays: openingHours.days,
      workWeeks: new Map(
        workWeeks.map((workWeek) => [workWeek.agentId, workWeek.days]),
      ),
      closures: await manager.findBy(Closure, touchesRange),
      absences: await manager.find(Absence, {
        select: { agentId: true, firstDay: true, lastDay: true },
        where: { agentId, ...touchesRange },
      }),
      blockedSlots: await manager.find(BlockedSlot, {
        select: { agentId: true, day: true, startTime: true, endTime: true },
        where: { agentId, day },
      }),
      appointments: await manager.find(Appointment, {
        select: { agentId: true, day: true, startTime: true, endTime: true },
        where: {
          agentId,
          day,
          status: Not(AppointmentStatus.Cancelled),
          ...(ignoredAppointmentId && { id: Not(ignoredAppointmentId) }),
        },
      }),
    });
  }

  private get agentId(): string {
    return this.authenticationContext.requireUser().id;
  }

  private async remove(
    entity: EntityTarget<Absence | BlockedSlot>,
    id: string,
  ): Promise<void> {
    const { affected } = await this.dataSource
      .getRepository(entity)
      .delete({ id, agentId: this.agentId });
    if (!affected) throw new NotFoundException();
  }
}
