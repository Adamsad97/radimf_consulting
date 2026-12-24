import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { BeneficiariesModule } from '../beneficiaries/beneficiaries.module.js';
import { MessageTemplatesModule } from '../message-templates/message-templates.module.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';

@Module({
  imports: [ActivityLogModule, BeneficiariesModule, MessageTemplatesModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
