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
import { createInputSchema } from '../validation/create-input-schema.js';
import {
  readDayRange,
  readInteger,
  readTrimmedText,
} from '../validation/readers.js';
import { ClosuresService, type NewClosure } from './closures.service.js';

const newClosureSchema = createInputSchema<NewClosure>((fields) => ({
  ...readDayRange(fields),
  reason: readTrimmedText(fields, 'reason'),
}));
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
  findUpcoming() {
    return this.closuresService.findUpcoming();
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
