import { Controller, Get, Query } from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import { createInputSchema } from '../validation/create-input-schema.js';
import { readChoice } from '../validation/readers.js';
import {
  STATISTICS_PERIODS,
  StatisticsService,
  type StatisticsPeriod,
} from './statistics.service.js';

const periodSchema = createInputSchema<{ period: StatisticsPeriod }>(
  (fields) => ({
    period: readChoice(fields, 'period', STATISTICS_PERIODS),
  }),
);

@Controller('statistics')
@AllowRoles(UserRole.Administrator)
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('activity')
  getActivity(
    @Query({ schema: periodSchema }) { period }: { period: StatisticsPeriod },
  ) {
    return this.statisticsService.getActivity(period);
  }

  @Get('overview')
  getOverview() {
    return this.statisticsService.getOverview();
  }
}
