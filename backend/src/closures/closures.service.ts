import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { Between, MoreThanOrEqual, type DataSource } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import {
  Appointment,
  AppointmentStatus,
} from '../appointments/appointment.entity.js';
import { getParisToday } from '../date-time/paris-time.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Closure } from './closure.entity.js';
import { listFrenchPublicHolidays } from './french-public-holidays.js';

export type NewClosure = Omit<Closure, 'id'>;

const describePeriod = ({ firstDay, lastDay }: NewClosure): string =>
  firstDay === lastDay ? firstDay : `${firstDay} – ${lastDay}`;

@Injectable()
export class ClosuresService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /** En cours ou à venir. `appointmentCount` : rendez-vous déjà pris, à déplacer. */
  async findUpcoming(): Promise<(Closure & { appointmentCount: number })[]> {
    const today = getParisToday();
    const closures = await this.dataSource.getRepository(Closure).find({
      where: { lastDay: MoreThanOrEqual(today) },
      order: { firstDay: 'ASC' },
    });
    return Promise.all(
      closures.map(async ({ id, firstDay, lastDay, reason }) => ({
        id,
        firstDay,
        lastDay,
        reason,
        appointmentCount: await this.dataSource
          .getRepository(Appointment)
          .countBy({
            day: Between(firstDay > today ? firstDay : today, lastDay),
            status: AppointmentStatus.Confirmed,
          }),
      })),
    );
  }

  /** Jours fermés à venir, sans le motif : il ne concerne que le personnel. */
  findUpcomingDays(): Promise<Pick<Closure, 'firstDay' | 'lastDay'>[]> {
    return this.dataSource.getRepository(Closure).find({
      select: { firstDay: true, lastDay: true },
      where: { lastDay: MoreThanOrEqual(getParisToday()) },
      order: { firstDay: 'ASC' },
    });
  }

  async add(newClosure: NewClosure): Promise<Closure> {
    const addedClosure = await this.dataSource.transaction(async (manager) => {
      const closure = await manager.save(manager.create(Closure, newClosure));
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action: `Fermeture ajoutée : ${newClosure.reason}`,
          subject: describePeriod(newClosure),
        },
        manager,
      );
      return closure;
    });
    await this.informAgents([addedClosure]);
    return addedClosure;
  }

  /** Les jours passés ou déjà fermés ne sont pas ajoutés. */
  async addPublicHolidays(year: number): Promise<Closure[]> {
    const addedClosures = await this.dataSource.transaction(async (manager) => {
      // Un double clic ne doit pas ajouter deux fois les mêmes jours.
      await manager.query('LOCK TABLE closures IN SHARE ROW EXCLUSIVE MODE');
      const closures = await manager.find(Closure);
      const newClosures = listFrenchPublicHolidays(year)
        .filter(
          ({ date }) =>
            date >= getParisToday() &&
            !closures.some(
              ({ firstDay, lastDay }) => firstDay <= date && date <= lastDay,
            ),
        )
        .map(({ date, name }) =>
          manager.create(Closure, {
            firstDay: date,
            lastDay: date,
            reason: name,
          }),
        );
      if (newClosures.length === 0) return [];
      await manager.save(newClosures);
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action: `Jours fériés ${year} ajoutés (${newClosures.length})`,
        },
        manager,
      );
      return newClosures;
    });
    await this.informAgents(addedClosures);
    return addedClosures;
  }

  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const closure = await manager.findOneBy(Closure, { id });
      if (!closure || !(await manager.delete(Closure, { id })).affected)
        throw new NotFoundException();
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action: `Fermeture retirée : ${closure.reason}`,
          subject: describePeriod(closure),
        },
        manager,
      );
    });
  }

  /** Seuls les agents qui ont des rendez-vous à déplacer sont prévenus. */
  private async informAgents(closures: Closure[]): Promise<void> {
    for (const closure of closures) {
      const appointments = await this.dataSource
        .getRepository(Appointment)
        .findBy({
          day: Between(closure.firstDay, closure.lastDay),
          status: AppointmentStatus.Confirmed,
        });
      for (const agentId of new Set(
        appointments.map((appointment) => appointment.agentId),
      ))
        await this.notificationsService.informAgent(agentId, {
          kind: NotificationKind.Appointment,
          text: `Fermeture de l'agence (${describePeriod(closure)}) : ${appointments.filter((appointment) => appointment.agentId === agentId).length} rendez-vous à déplacer.`,
          path: '/espace-pro/agendas',
        });
    }
  }
}
