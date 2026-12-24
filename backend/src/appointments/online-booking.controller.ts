import { CurrentUser, Public } from '@nestjs/authentication';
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
import { minutes, Throttle } from '@nestjs/throttler';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import type { DayRange } from '../availability/availability.service.js';
import {
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import {
  dayRangeSchema,
  onlineBookingSchema,
  onlineCancellationSchema,
  slotChoiceSchema,
  slotSearchSchema,
  visitorBookingSchema,
  type OnlineBooking,
  type SlotChoice,
  type SlotSearch,
  type VisitorBooking,
} from './appointments.schemas.js';
import { OnlineBookingService } from './online-booking.service.js';

/** Page publique « Prendre rendez-vous ». */
@Controller()
export class PublicBookingController {
  constructor(private readonly onlineBookingService: OnlineBookingService) {}

  @Public()
  @Get('public-available-slots')
  findSlots(@Query({ schema: slotSearchSchema }) search: SlotSearch) {
    return this.onlineBookingService.findSlots(search);
  }

  /** Limité par adresse IP : personne ne doit pouvoir remplir l'agenda ni inonder une boîte de réception. */
  @Public()
  @Throttle({ default: { limit: 10, ttl: minutes(15) } })
  @Post('public-appointments')
  book(@Body({ schema: visitorBookingSchema }) booking: VisitorBooking) {
    return this.onlineBookingService.bookForVisitor(booking);
  }
}

/** Rendez-vous du bénéficiaire connecté. */
@Controller('my-appointments')
@AllowRoles(UserRole.Beneficiary)
export class MyAppointmentsController {
  constructor(private readonly onlineBookingService: OnlineBookingService) {}

  @Get()
  findOwn(@CurrentUser() beneficiary: UserAccount) {
    return this.onlineBookingService.findOwn(beneficiary.id);
  }

  @Throttle({ default: { limit: 10, ttl: minutes(15) } })
  @Post()
  book(
    @CurrentUser() beneficiary: UserAccount,
    @Body({ schema: onlineBookingSchema }) booking: OnlineBooking,
  ) {
    return this.onlineBookingService.bookForBeneficiary(beneficiary, booking);
  }

  @Get(':appointmentId/available-slots')
  findSlotsToMove(
    @CurrentUser() beneficiary: UserAccount,
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Query({ schema: dayRangeSchema }) range: DayRange,
  ) {
    return this.onlineBookingService.findSlotsToMove(
      beneficiary.id,
      appointmentId,
      range,
    );
  }

  @Post(':appointmentId/move')
  @HttpCode(204)
  async move(
    @CurrentUser() beneficiary: UserAccount,
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Body({ schema: slotChoiceSchema }) slot: SlotChoice,
  ): Promise<void> {
    await this.onlineBookingService.move(beneficiary.id, appointmentId, slot);
  }

  @Post(':appointmentId/cancel')
  @HttpCode(204)
  async cancel(
    @CurrentUser() beneficiary: UserAccount,
    @Param('appointmentId', ParseUUIDPipe) appointmentId: string,
    @Body({ schema: onlineCancellationSchema }) { reason }: { reason: string },
  ): Promise<void> {
    await this.onlineBookingService.cancel(
      beneficiary.id,
      appointmentId,
      reason,
    );
  }
}
