import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { AppointmentsModule } from '../appointments/appointments.module.js';
import { UserAuthenticationModule } from '../authentication/user-authentication.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { StaffAccountsController } from './staff-accounts.controller.js';
import { StaffAccountsService } from './staff-accounts.service.js';

@Module({
  imports: [
    ActivityLogModule,
    AppointmentsModule,
    NotificationsModule,
    UserAuthenticationModule,
  ],
  controllers: [StaffAccountsController],
  providers: [StaffAccountsService],
})
export class StaffAccountsModule {}
