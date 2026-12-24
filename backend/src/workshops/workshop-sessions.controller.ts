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
  Query,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import type { WorkshopAttendance } from './workshop.entity.js';
import {
  attendanceSchema,
  participantFieldSchema,
  participantReminderSchema,
  participantSchema,
  sessionDetailsSchema,
  sessionSearchSchema,
  type Participant,
  type ParticipantField,
  type ParticipantReminder,
  type SessionDetails,
  type SessionSearch,
} from './workshops.schemas.js';
import { WorkshopsService } from './workshops.service.js';

/** Gestion des ateliers. Seul l'administrateur programme, modifie et annule. */
@Controller('workshop-sessions')
@AllowRoles(UserRole.Agent, UserRole.Administrator)
export class WorkshopSessionsController {
  constructor(private readonly workshopsService: WorkshopsService) {}

  @Get()
  findPage(@Query({ schema: sessionSearchSchema }) search: SessionSearch) {
    return this.workshopsService.findPage(search);
  }

  @Get(':sessionId')
  findOne(@Param('sessionId', ParseUUIDPipe) id: string) {
    return this.workshopsService.findOne(id);
  }

  @AllowRoles(UserRole.Administrator)
  @Post()
  schedule(@Body({ schema: sessionDetailsSchema }) details: SessionDetails) {
    return this.workshopsService.schedule(details);
  }

  @AllowRoles(UserRole.Administrator)
  @Put(':sessionId')
  @HttpCode(204)
  async update(
    @Param('sessionId', ParseUUIDPipe) id: string,
    @Body({ schema: sessionDetailsSchema }) details: SessionDetails,
  ): Promise<void> {
    await this.workshopsService.update(id, details);
  }

  @AllowRoles(UserRole.Administrator)
  @Post(':sessionId/cancel')
  @HttpCode(204)
  async cancel(@Param('sessionId', ParseUUIDPipe) id: string): Promise<void> {
    await this.workshopsService.cancel(id);
  }

  @Post(':sessionId/reminders')
  @HttpCode(200)
  remindParticipants(
    @Param('sessionId', ParseUUIDPipe) id: string,
    @Body({ schema: participantReminderSchema }) reminder: ParticipantReminder,
  ) {
    return this.workshopsService.remindParticipants(id, reminder);
  }

  @Post(':sessionId/registrations')
  addParticipant(
    @Param('sessionId', ParseUUIDPipe) id: string,
    @Body({ schema: participantSchema }) participant: Participant,
  ) {
    return this.workshopsService.addParticipant(id, participant);
  }

  @Delete(':sessionId/registrations/:registrationId')
  @HttpCode(204)
  async removeParticipant(
    @Param('sessionId', ParseUUIDPipe) id: string,
    @Param('registrationId', ParseUUIDPipe) registrationId: string,
  ): Promise<void> {
    await this.workshopsService.removeParticipant(id, registrationId);
  }

  @Put(':sessionId/registrations/:registrationId/attendance')
  @HttpCode(204)
  async recordAttendance(
    @Param('sessionId', ParseUUIDPipe) id: string,
    @Param('registrationId', ParseUUIDPipe) registrationId: string,
    @Body({ schema: attendanceSchema })
    { attendance }: { attendance: WorkshopAttendance },
  ): Promise<void> {
    await this.workshopsService.recordAttendance(
      id,
      registrationId,
      attendance,
    );
  }

  @Post(':sessionId/registrations/:registrationId/reveal')
  @HttpCode(200)
  revealParticipantField(
    @Param('sessionId', ParseUUIDPipe) id: string,
    @Param('registrationId', ParseUUIDPipe) registrationId: string,
    @Body({ schema: participantFieldSchema })
    { field }: { field: ParticipantField },
  ) {
    return this.workshopsService.revealParticipantField(
      id,
      registrationId,
      field,
    );
  }
}

@Controller('beneficiaries')
@AllowRoles(UserRole.Administrator)
export class BeneficiaryWorkshopsController {
  constructor(private readonly workshopsService: WorkshopsService) {}

  @Get(':beneficiaryId/workshops')
  findAll(@Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string) {
    return this.workshopsService.findRegisteredBy(beneficiaryId);
  }
}
