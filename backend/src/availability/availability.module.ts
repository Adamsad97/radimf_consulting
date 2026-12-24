import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { AvailabilityController } from './availability.controller.js';
import { AvailabilityService } from './availability.service.js';
import { OpeningHoursAlertsService } from './opening-hours-alerts.service.js';

@Module({
  imports: [NotificationsModule, SettingsModule],
  controllers: [AvailabilityController],
  providers: [AvailabilityService, OpeningHoursAlertsService],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
