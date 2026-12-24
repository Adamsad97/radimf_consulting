import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { BeneficiariesModule } from '../beneficiaries/beneficiaries.module.js';
import { DocumentsModule } from '../documents/documents.module.js';
import { MessageTemplatesModule } from '../message-templates/message-templates.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UserAccountsModule } from '../user-accounts/user-accounts.module.js';
import { BeneficiaryHistoryService } from './beneficiary-history.service.js';
import { CaseFileAccessService } from './case-file-access.service.js';
import { CaseFileDocumentsController } from './case-file-documents.controller.js';
import { CaseFileDocumentsService } from './case-file-documents.service.js';
import {
  BeneficiaryHistoryController,
  CaseFilesController,
} from './case-files.controller.js';
import { CaseFilesService } from './case-files.service.js';
import { DocumentEmailsService } from './document-emails.service.js';
import { DocumentRemindersService } from './document-reminders.service.js';
import { MyCaseFilesController } from './my-case-files.controller.js';
import { MyCaseFilesService } from './my-case-files.service.js';
import { UploadLinksController } from './upload-links.controller.js';
import { UploadLinksService } from './upload-links.service.js';

@Module({
  imports: [
    ActivityLogModule,
    BeneficiariesModule,
    DocumentsModule,
    MessageTemplatesModule,
    NotificationsModule,
    SettingsModule,
    UserAccountsModule,
  ],
  controllers: [
    CaseFilesController,
    CaseFileDocumentsController,
    BeneficiaryHistoryController,
    MyCaseFilesController,
    UploadLinksController,
  ],
  providers: [
    BeneficiaryHistoryService,
    CaseFileAccessService,
    CaseFileDocumentsService,
    CaseFilesService,
    DocumentEmailsService,
    DocumentRemindersService,
    MyCaseFilesService,
    UploadLinksService,
  ],
  exports: [CaseFileDocumentsService, DocumentRemindersService],
})
export class CaseFilesModule {}
