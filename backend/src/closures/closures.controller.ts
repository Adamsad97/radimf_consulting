import { Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';
import {
  readDate,
  readInteger,
  readTrimmedText,
} from '../validation/readers.js';
import { ClosuresService, type NewClosure } from './closures.service.js';

/** Sans dernier jour, la fermeture dure un seul jour. */
const newClosureSchema = createInputSchema<NewClosure>((fields) => {
  const firstDay = readDate(fields, 'firstDay');
  const lastDay = fields.lastDay ? readDate(fields, 'lastDay') : firstDay;
  if (lastDay < firstDay)
    throw new InvalidInputError('lastDay must not be before firstDay');
  return { firstDay, lastDay, reason: readTrimmedText(fields, 'reason') };
});
const publicHolidaysSchema = createInputSchema<{ year: number }>((fields) => ({
  year: readInteger(fields, 'year', 2024, 2100),
}));

@Controller()
export class ClosuresController {
  constructor(private readonly closuresService: ClosuresService) {}

  @Public()
  @Get('public-closures')
  findUpcomingDays() {
    return this.closuresService.findUpcomingDays();
  }

  @AllowRoles(UserRole.Agent, UserRole.Administrator)
  @Get('closures')
  findAll() {
    return this.closuresService.findAll();
  }

  @AllowRoles(UserRole.Administrator)
  @Post('closures')
  add(@Body({ schema: newClosureSchema }) newClosure: NewClosure) {
    return this.closuresService.add(newClosure);
  }

  @AllowRoles(UserRole.Administrator)
  @Post('closures/public-holidays')
  addPublicHolidays(
    @Body({ schema: publicHolidaysSchema }) { year }: { year: number },
  ) {
    return this.closuresService.addPublicHolidays(year);
  }

  @AllowRoles(UserRole.Administrator)
  @Delete('closures/:closureId')
  @HttpCode(204)
  async remove(
    @Param('closureId', ParseUUIDPipe) closureId: string,
  ): Promise<void> {
    await this.closuresService.remove(closureId);
  }
}
