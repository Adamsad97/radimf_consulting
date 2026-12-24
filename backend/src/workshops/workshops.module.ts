import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { UserAccountsModule } from '../user-accounts/user-accounts.module.js';
import {
  MyWorkshopsController,
  PublicWorkshopsController,
} from './online-workshops.controller.js';
import { WorkshopRegistrationsService } from './workshop-registrations.service.js';
import { WorkshopRemindersService } from './workshop-reminders.service.js';
import {
  BeneficiaryWorkshopsController,
  WorkshopSessionsController,
} from './workshop-sessions.controller.js';
import { WorkshopsService } from './workshops.service.js';

@Module({
  imports: [ActivityLogModule, NotificationsModule, UserAccountsModule],
  controllers: [
    BeneficiaryWorkshopsController,
    MyWorkshopsController,
    PublicWorkshopsController,
    WorkshopSessionsController,
  ],
  providers: [
    WorkshopRegistrationsService,
    WorkshopRemindersService,
    WorkshopsService,
  ],
  exports: [WorkshopRemindersService],
})
export class WorkshopsModule {}
