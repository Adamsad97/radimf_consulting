import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { IsNull, type DataSource } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { ServiceOffering } from './service-offering.entity.js';

export type ServiceOfferingDetails = Pick<
  ServiceOffering,
  | 'title'
  | 'durationInMinutes'
  | 'priceInCents'
  | 'description'
  | 'isBookableOnline'
>;

@Injectable()
export class ServiceOfferingsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
  ) {}

  findAll(): Promise<ServiceOffering[]> {
    return this.dataSource
      .getRepository(ServiceOffering)
      .find({ where: { archivedAt: IsNull() }, order: { createdAt: 'ASC' } });
  }

  add(details: ServiceOfferingDetails): Promise<{ id: string }> {
    return this.dataSource.transaction(async (manager) => {
      const { id } = await manager.save(
        manager.create(ServiceOffering, details),
      );
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action: 'Prestation ajoutée',
          subject: details.title,
        },
        manager,
      );
      return { id };
    });
  }

  update(id: string, details: ServiceOfferingDetails): Promise<void> {
    return this.change(id, details, 'Prestation modifiée');
  }

  archive(id: string): Promise<void> {
    return this.change(id, { archivedAt: new Date() }, 'Prestation retirée');
  }

  private async change(
    id: string,
    changes: Partial<ServiceOffering>,
    action: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const serviceOffering = await manager.findOneBy(ServiceOffering, {
        id,
        archivedAt: IsNull(),
      });
      if (!serviceOffering) throw new NotFoundException();
      await manager.update(ServiceOffering, { id }, changes);
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action,
          subject: changes.title ?? serviceOffering.title,
        },
        manager,
      );
    });
  }
}
