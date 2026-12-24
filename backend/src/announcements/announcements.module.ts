import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import {
  AnnouncementsController,
  PublicAnnouncementsController,
} from './announcements.controller.js';
import { AnnouncementsService } from './announcements.service.js';

@Module({
  imports: [ActivityLogModule],
  controllers: [AnnouncementsController, PublicAnnouncementsController],
  providers: [AnnouncementsService],
})
export class AnnouncementsModule {}
