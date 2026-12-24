import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import {
  deactivateStaffAccountSchema,
  revealPrivateFieldSchema,
  staffAccountSearchSchema,
  suspendStaffAccountSchema,
  updateStaffAccountSchema,
  type PrivateField,
  type StaffAccountChanges,
  type Suspension,
} from './staff-accounts.schemas.js';
import { StaffAccountsService } from './staff-accounts.service.js';

/** Comptes des agents et des administrateurs. Leur création passe par une invitation (/invitations/staff). */
@Controller('staff-accounts')
@AllowRoles(UserRole.Administrator)
export class StaffAccountsController {
  constructor(private readonly staffAccountsService: StaffAccountsService) {}

  @Get()
  findAll(
    @Query({ schema: staffAccountSearchSchema }) { search }: { search: string },
  ) {
    return this.staffAccountsService.findAll(search);
  }

  @Put(':accountId')
  update(
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Body({ schema: updateStaffAccountSchema }) changes: StaffAccountChanges,
  ) {
    return this.staffAccountsService.update(accountId, changes);
  }

  @Post(':accountId/reveal')
  @HttpCode(200)
  revealPrivateField(
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Body({ schema: revealPrivateFieldSchema })
    { field }: { field: PrivateField },
  ) {
    return this.staffAccountsService.revealPrivateField(accountId, field);
  }

  @Post(':accountId/suspend')
  @HttpCode(204)
  async suspend(
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Body({ schema: suspendStaffAccountSchema }) suspension: Suspension,
  ): Promise<void> {
    await this.staffAccountsService.suspend(accountId, suspension);
  }

  @Post(':accountId/deactivate')
  @HttpCode(204)
  async deactivate(
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Body({ schema: deactivateStaffAccountSchema })
    { reason }: { reason: string },
  ): Promise<void> {
    await this.staffAccountsService.deactivate(accountId, reason);
  }

  @Post(':accountId/reactivate')
  @HttpCode(204)
  async reactivate(
    @Param('accountId', ParseUUIDPipe) accountId: string,
  ): Promise<void> {
    await this.staffAccountsService.reactivate(accountId);
  }

  @Post(':accountId/resend-staff-code')
  @HttpCode(204)
  async resendStaffCode(
    @Param('accountId', ParseUUIDPipe) accountId: string,
  ): Promise<void> {
    await this.staffAccountsService.resendStaffCode(accountId);
  }
}
