import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { IsNull, type DataSource, type EntityManager } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { findViolatedConstraint } from '../database/find-violated-constraint.js';
import { CaseFileType } from './case-file-type.entity.js';

export type CaseFileTypeDetails = Pick<CaseFileType, 'name' | 'steps'>;

@Injectable()
export class CaseFileTypesService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
  ) {}

  findAll(): Promise<CaseFileType[]> {
    return this.dataSource
      .getRepository(CaseFileType)
      .find({ where: { archivedAt: IsNull() }, order: { createdAt: 'ASC' } });
  }

  add(details: CaseFileTypeDetails): Promise<{ id: string }> {
    return this.refuseDuplicateName(async (manager) => {
      const { id } = await manager.save(manager.create(CaseFileType, details));
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action: 'Type de dossier créé',
          subject: details.name,
        },
        manager,
      );
      return { id };
    });
  }

  update(id: string, details: CaseFileTypeDetails): Promise<void> {
    return this.change(
      id,
      details,
      `Étapes modifiées (${details.steps.length})`,
    );
  }

  archive(id: string): Promise<void> {
    return this.change(
      id,
      { archivedAt: new Date() },
      'Type de dossier retiré',
    );
  }

  private change(
    id: string,
    changes: Partial<CaseFileType>,
    action: string,
  ): Promise<void> {
    return this.refuseDuplicateName(async (manager) => {
      const caseFileType = await manager.findOneBy(CaseFileType, {
        id,
        archivedAt: IsNull(),
      });
      if (!caseFileType) throw new NotFoundException();
      await manager.update(CaseFileType, { id }, changes);
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action,
          subject: changes.name ?? caseFileType.name,
        },
        manager,
      );
    });
  }

  private async refuseDuplicateName<Result>(
    work: (manager: EntityManager) => Promise<Result>,
  ): Promise<Result> {
    try {
      return await this.dataSource.transaction(work);
    } catch (error) {
      if (
        findViolatedConstraint(error) === 'case_file_types_active_name_unique'
      )
        throw new ConflictException('Name already used');
      throw error;
    }
  }
}
