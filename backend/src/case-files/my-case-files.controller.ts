import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
} from '@nestjs/common';
import { minutes, Throttle } from '@nestjs/throttler';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import {
  AcceptDocument,
  PrivateDocument,
  type UploadedDocument,
} from '../documents/accept-document.decorator.js';
import {
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { CaseFileDocumentsService } from './case-file-documents.service.js';
import { documentUploadSchema } from './case-files.schemas.js';
import { MyCaseFilesService } from './my-case-files.service.js';

/** Démarches et documents du bénéficiaire connecté. */
@Controller()
@AllowRoles(UserRole.Beneficiary)
export class MyCaseFilesController {
  constructor(
    private readonly myCaseFilesService: MyCaseFilesService,
    private readonly documentsService: CaseFileDocumentsService,
  ) {}

  @Get('my-case-files')
  findAll(@CurrentUser() beneficiary: UserAccount) {
    return this.myCaseFilesService.findAll(beneficiary.id);
  }

  @Get('my-case-files/:caseFileId')
  findOne(
    @CurrentUser() beneficiary: UserAccount,
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
  ) {
    return this.myCaseFilesService.findOne(beneficiary.id, caseFileId);
  }

  @Throttle({ default: { limit: 40, ttl: minutes(15) } })
  @AcceptDocument()
  @Post('my-case-files/:caseFileId/documents')
  @HttpCode(204)
  async sendDocument(
    @CurrentUser() beneficiary: UserAccount,
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: documentUploadSchema })
    { requestedDocumentId }: { requestedDocumentId?: string },
    @UploadedFile() file?: UploadedDocument,
  ): Promise<void> {
    await this.documentsService.receiveFromBeneficiary(
      beneficiary,
      caseFileId,
      requestedDocumentId,
      file,
    );
  }

  @Get('my-documents')
  findDocuments(@CurrentUser() beneficiary: UserAccount) {
    return this.myCaseFilesService.findDocuments(beneficiary.id);
  }

  @PrivateDocument()
  @Get('my-documents/:documentId/content')
  openDocument(
    @CurrentUser() beneficiary: UserAccount,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    return this.documentsService.openForBeneficiary(beneficiary.id, documentId);
  }
}
