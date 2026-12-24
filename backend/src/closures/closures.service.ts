import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { MoreThanOrEqual, type DataSource } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { Closure } from './closure.entity.js';
import { listFrenchPublicHolidays } from './french-public-holidays.js';

export type NewClosure = Omit<Closure, 'id'>;

const parisDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
});
const describePeriod = ({ firstDay, lastDay }: NewClosure): string =>
  firstDay === lastDay ? firstDay : `${firstDay} – ${lastDay}`;

@Injectable()
export class ClosuresService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
  ) {}

  findAll(): Promise<Closure[]> {
    return this.dataSource
      .getRepository(Closure)
      .find({ order: { firstDay: 'ASC' } });
  }

  /** Jours fermés à venir, sans le motif : il ne concerne que le personnel. */
  findUpcomingDays(): Promise<Pick<Closure, 'firstDay' | 'lastDay'>[]> {
    return this.dataSource.getRepository(Closure).find({
      select: { firstDay: true, lastDay: true },
      where: { lastDay: MoreThanOrEqual(parisDateFormat.format(new Date())) },
      order: { firstDay: 'ASC' },
    });
  }

  add(newClosure: NewClosure): Promise<Closure> {
    return this.dataSource.transaction(async (manager) => {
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
  }

  /** Les jours déjà fermés ne sont pas ajoutés deux fois. */
  addPublicHolidays(year: number): Promise<Closure[]> {
    return this.dataSource.transaction(async (manager) => {
      // Un double clic ne doit pas ajouter deux fois les mêmes jours.
      await manager.query('LOCK TABLE closures IN SHARE ROW EXCLUSIVE MODE');
      const closures = await manager.find(Closure);
      const newClosures = listFrenchPublicHolidays(year)
        .filter(
          ({ date }) =>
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
}
