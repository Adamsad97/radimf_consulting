import { Controller, Get, Header, Query } from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import { createActivityLogCsv } from './activity-log-csv.js';
import {
  activityLogAudienceSchema,
  activityLogFiltersSchema,
  activityLogPageSchema,
  type ActivityLogFilters,
  type ActivityLogPage,
  type Audience,
} from './activity-log.schemas.js';
import { ActivityLogService } from './activity-log.service.js';

@Controller('activity-log')
@AllowRoles(UserRole.Administrator)
export class ActivityLogController {
  constructor(private readonly activityLogService: ActivityLogService) {}

  @Get()
  findPage(@Query({ schema: activityLogPageSchema }) query: ActivityLogPage) {
    return this.activityLogService.findPage(query);
  }

  @Get('authors')
  findAuthors(
    @Query({ schema: activityLogAudienceSchema })
    { audience }: { audience: Audience },
  ) {
    return this.activityLogService.findAuthors(audience);
  }

  @Get('export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header(
    'Content-Disposition',
    'attachment; filename="journal-activite-radimf.csv"',
  )
  async export(
    @Query({ schema: activityLogFiltersSchema }) filters: ActivityLogFilters,
  ): Promise<string> {
    return createActivityLogCsv(
      await this.activityLogService.findAllForExport(filters),
    );
  }
}
