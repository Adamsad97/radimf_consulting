import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { DocumentsModule } from '../documents/documents.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { DataRetentionService } from './data-retention.service.js';
import { PersonalDataController } from './personal-data.controller.js';
import { PersonalDataService } from './personal-data.service.js';

@Module({
  imports: [ActivityLogModule, DocumentsModule, SettingsModule],
  controllers: [PersonalDataController],
  providers: [DataRetentionService, PersonalDataService],
  exports: [DataRetentionService],
})
export class DataRetentionModule {}
