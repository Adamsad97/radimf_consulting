import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import { createInputSchema } from '../validation/create-input-schema.js';
import {
  readDate,
  readDayRange,
  readTrimmedText,
} from '../validation/readers.js';
import {
  AvailabilityService,
  type NewAbsence,
  type NewBlockedSlot,
} from './availability.service.js';
import { readTimePeriod, readWeekDays } from './read-week-days.js';
import type { WeekDay } from './time-periods.js';

const weekSchema = createInputSchema<{ days: WeekDay[] }>((fields) => ({
  days: readWeekDays(fields),
}));
const newAbsenceSchema = createInputSchema<NewAbsence>((fields) => ({
  ...readDayRange(fields),
  reason: readTrimmedText(fields, 'reason'),
}));
const newBlockedSlotSchema = createInputSchema<NewBlockedSlot>((fields) => ({
  day: readDate(fields, 'day'),
  ...readTimePeriod(fields),
  reason: readTrimmedText(fields, 'reason'),
}));

/** Chaque agent règle ses propres disponibilités. */
@Controller('availability')
@AllowRoles(UserRole.Agent)
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get()
  findOwn() {
    return this.availabilityService.findOwn();
  }

  /** Jours travaillés d'un agent, pour afficher son agenda. */
  @AllowRoles(UserRole.Agent, UserRole.Administrator)
  @Get('agents/:agentId/week')
  async findWeek(@Param('agentId', ParseUUIDPipe) agentId: string) {
    return { days: await this.availabilityService.findWeek(agentId) };
  }

  @Put('week')
  @HttpCode(204)
  async saveWeek(
    @Body({ schema: weekSchema }) { days }: { days: WeekDay[] },
  ): Promise<void> {
    await this.availabilityService.saveWeek(days);
  }

  @Post('absences')
  addAbsence(@Body({ schema: newAbsenceSchema }) newAbsence: NewAbsence) {
    return this.availabilityService.addAbsence(newAbsence);
  }

  @Delete('absences/:absenceId')
  @HttpCode(204)
  async removeAbsence(
    @Param('absenceId', ParseUUIDPipe) absenceId: string,
  ): Promise<void> {
    await this.availabilityService.removeAbsence(absenceId);
  }

  @Post('blocked-slots')
  blockSlot(
    @Body({ schema: newBlockedSlotSchema }) newBlockedSlot: NewBlockedSlot,
  ) {
    return this.availabilityService.blockSlot(newBlockedSlot);
  }

  @Delete('blocked-slots/:blockedSlotId')
  @HttpCode(204)
  async unblockSlot(
    @Param('blockedSlotId', ParseUUIDPipe) blockedSlotId: string,
  ): Promise<void> {
    await this.availabilityService.unblockSlot(blockedSlotId);
  }
}
