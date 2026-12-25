import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import type { DayRange } from '../availability/availability.service.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import { AppointmentTransfersService } from './appointment-transfers.service.js';
import {
  agendaSchema,
  appointmentReassignmentSchema,
  attendanceSchema,
  reassignmentSchema,
  slotChoiceSchema,
  staffBookingSchema,
  staffCancellationSchema,
  staffSlotSearchSchema,
  transferPreviewSchema,
  type AppointmentReassignment,
  type Attendance,
  type Reassignment,
  type SlotChoice,
  type StaffBooking,
  type StaffSlotSearch,
  type TransferPreview,
} from './appointments.schemas.js';
import { AppointmentsService } from './appointments.service.js';

@Controller('appointments')
@AllowRoles(UserRole.Agent, UserRole.Administrator)
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get()
  findAgenda(
    @Query({ schema: agendaSchema }) agenda: DayRange & { agentId?: string },
  ) {
    return this.appointmentsService.findAgenda(agenda);
  }

  @Get('agents')
  findAgents() {
    return this.appointmentsService.findAgents();
  }

  @Get('available-slots')
  findSlots(@Query({ schema: staffSlotSearchSchema }) search: StaffSlotSearch) {
    return this.appointmentsService.findSlots(search);
  }

  /** Après les adresses fixes ci-dessus, sinon « agents » serait lu comme un identifiant. */
  @Get(':appointmentId')
  findOne(@Param('appointmentId', ParseUUIDPipe) appointmentId: string) {
    return this.appointmentsService.findOne(appointmentId);
  }

  @Post()
  book(@Body({ schema: staffBookingSchema }) booking: StaffBooking) {
    return this.appointmentsService.book(booking);
  }

  @Post(':appointmentId/move')
  @HttpCode(204)
  async move(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Body({ schema: slotChoiceSchema }) slot: SlotChoice,
  ): Promise<void> {
    await this.appointmentsService.move(appointmentId, slot);
  }

  @Post(':appointmentId/reassign')
  @HttpCode(204)
  async reassign(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Body({ schema: appointmentReassignmentSchema })
    reassignment: AppointmentReassignment,
  ): Promise<void> {
    await this.appointmentsService.reassign(appointmentId, reassignment);
  }

  @Post(':appointmentId/cancel')
  @HttpCode(204)
  async cancel(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Body({ schema: staffCancellationSchema }) { reason }: { reason: string },
  ): Promise<void> {
    await this.appointmentsService.cancel(appointmentId, reason);
  }

  @Post(':appointmentId/attendance')
  @HttpCode(204)
  async recordAttendance(
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Body({ schema: attendanceSchema }) { status }: { status: Attendance },
  ): Promise<void> {
    await this.appointmentsService.recordAttendance(appointmentId, status);
  }
}

/** Bénéficiaires confiés à un autre agent, avec leurs rendez-vous à venir. */
@Controller('reassignments')
@AllowRoles(UserRole.Administrator)
export class ReassignmentsController {
  constructor(
    private readonly appointmentTransfersService: AppointmentTransfersService,
  ) {}

  @Post('preview')
  @HttpCode(200)
  preview(@Body({ schema: transferPreviewSchema }) preview: TransferPreview) {
    return this.appointmentTransfersService.preview(preview);
  }

  @Post()
  @HttpCode(204)
  async reassign(
    @Body({ schema: reassignmentSchema }) reassignment: Reassignment,
  ): Promise<void> {
    await this.appointmentTransfersService.reassign(reassignment);
  }
}
