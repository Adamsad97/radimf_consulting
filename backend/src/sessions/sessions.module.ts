import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  imports: [ActivityLogModule],
  controllers: [SessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
