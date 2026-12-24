import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module.js';
import { DocumentStorageService } from './document-storage.service.js';

@Module({
  imports: [SettingsModule],
  providers: [DocumentStorageService],
  exports: [DocumentStorageService],
})
export class DocumentsModule {}
