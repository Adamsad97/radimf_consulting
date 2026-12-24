import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { MessageTemplatesModule } from '../message-templates/message-templates.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { SurveyInvitationsService } from './survey-invitations.service.js';
import {
  MySurveysController,
  SurveyLinksController,
  SurveyResultsController,
} from './surveys.controller.js';
import { SurveysService } from './surveys.service.js';

@Module({
  imports: [
    ActivityLogModule,
    MessageTemplatesModule,
    NotificationsModule,
    SettingsModule,
  ],
  controllers: [
    MySurveysController,
    SurveyLinksController,
    SurveyResultsController,
  ],
  providers: [SurveyInvitationsService, SurveysService],
  exports: [SurveyInvitationsService],
})
export class SatisfactionModule {}
