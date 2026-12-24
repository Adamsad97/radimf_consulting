import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  In,
  LessThanOrEqual,
  MoreThanOrEqual,
  type DataSource,
  type EntityManager,
} from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { getParisToday } from '../date-time/paris-time.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import type { SortedPagination } from '../validation/readers.js';
import { Announcement, AnnouncementAudience } from './announcement.entity.js';

export type AnnouncementDetails = Omit<Announcement, 'id'>;

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findPage({ page, pageSize, order }: SortedPagination) {
    const [announcements, totalCount] = await this.dataSource
      .getRepository(Announcement)
      .findAndCount({
        order: { firstDay: order, id: order },
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
    return { announcements, totalCount };
  }

  /** À afficher aujourd'hui, les importantes d'abord. Sans rôle : un visiteur du site. */
  findCurrent(role?: UserRole): Promise<Announcement[]> {
    const audiences = [AnnouncementAudience.Everyone];
    if (role)
      audiences.push(
        role === UserRole.Beneficiary
          ? AnnouncementAudience.Beneficiaries
          : AnnouncementAudience.Staff,
      );
    const today = getParisToday();
    return this.dataSource.getRepository(Announcement).find({
      where: {
        audience: In(audiences),
        firstDay: LessThanOrEqual(today),
        lastDay: MoreThanOrEqual(today),
      },
      order: { level: 'DESC', firstDay: 'DESC' },
    });
  }

  add(details: AnnouncementDetails): Promise<{ id: string }> {
    return this.dataSource.transaction(async (manager) => {
      const { id } = await manager.save(manager.create(Announcement, details));
      await this.record('Annonce publiée', details.text, manager);
      return { id };
    });
  }

  async update(id: string, details: AnnouncementDetails): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      if (!(await manager.update(Announcement, { id }, details)).affected)
        throw new NotFoundException();
      await this.record('Annonce modifiée', details.text, manager);
    });
  }

  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const announcement = await manager.findOneBy(Announcement, { id });
      if (
        !announcement ||
        !(await manager.delete(Announcement, { id })).affected
      )
        throw new NotFoundException();
      await this.record('Annonce supprimée', announcement.text, manager);
    });
  }

  private record(
    action: string,
    subject: string,
    manager: EntityManager,
  ): Promise<void> {
    return this.activityLogService.record(
      { type: ActivityType.Settings, action, subject },
      manager,
    );
  }
}
