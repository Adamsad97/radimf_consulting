import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { AvailabilityModule } from '../availability/availability.module.js';
import { BeneficiariesModule } from '../beneficiaries/beneficiaries.module.js';
import { MessageTemplatesModule } from '../message-templates/message-templates.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UserAccountsModule } from '../user-accounts/user-accounts.module.js';
import { AppointmentSchedulingService } from './appointment-scheduling.service.js';
import { AppointmentRemindersService } from './appointment-reminders.service.js';
import { AppointmentTransfersService } from './appointment-transfers.service.js';
import {
  AppointmentsController,
  ReassignmentsController,
} from './appointments.controller.js';
import { AppointmentsService } from './appointments.service.js';
import {
  MyAppointmentsController,
  PublicBookingController,
} from './online-booking.controller.js';
import { OnlineBookingService } from './online-booking.service.js';

@Module({
  imports: [
    ActivityLogModule,
    AvailabilityModule,
    BeneficiariesModule,
    MessageTemplatesModule,
    NotificationsModule,
    SettingsModule,
    UserAccountsModule,
  ],
  controllers: [
    AppointmentsController,
    ReassignmentsController,
    PublicBookingController,
    MyAppointmentsController,
  ],
  providers: [
    AppointmentRemindersService,
    AppointmentsService,
    AppointmentSchedulingService,
    AppointmentTransfersService,
    OnlineBookingService,
  ],
  exports: [AppointmentRemindersService, AppointmentTransfersService],
})
export class AppointmentsModule {}
