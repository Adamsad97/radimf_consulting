import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { BeneficiariesModule } from '../beneficiaries/beneficiaries.module.js';
import { SentEmailsController } from './sent-emails.controller.js';
import { SentEmailsService } from './sent-emails.service.js';

@Module({
  imports: [ActivityLogModule, BeneficiariesModule],
  controllers: [SentEmailsController],
  providers: [SentEmailsService],
})
export class SentEmailsModule {}
