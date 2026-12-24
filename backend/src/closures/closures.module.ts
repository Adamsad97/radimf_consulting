import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ClosuresController } from './closures.controller.js';
import { ClosuresService } from './closures.service.js';

@Module({
  imports: [ActivityLogModule, NotificationsModule],
  controllers: [ClosuresController],
  providers: [ClosuresService],
})
export class ClosuresModule {}
