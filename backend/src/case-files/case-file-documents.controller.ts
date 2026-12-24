import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UploadedFile,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import {
  AcceptDocument,
  PrivateDocument,
  type UploadedDocument,
} from '../documents/accept-document.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import { CaseFileDocumentsService } from './case-file-documents.service.js';
import {
  documentRefusalSchema,
  documentRequestSchema,
} from './case-files.schemas.js';
import { UploadLinksService } from './upload-links.service.js';

/** Pièces d'un dossier, côté agent. */
@Controller('case-files/:caseFileId')
@AllowRoles(UserRole.Agent)
export class CaseFileDocumentsController {
  constructor(
    private readonly documentsService: CaseFileDocumentsService,
    private readonly uploadLinksService: UploadLinksService,
  ) {}

  @Post('requested-documents')
  @HttpCode(204)
  async request(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: documentRequestSchema }) { names }: { names: string[] },
  ): Promise<void> {
    await this.documentsService.request(caseFileId, names);
  }

  @Delete('requested-documents/:requestId')
  @HttpCode(204)
  async withdrawRequest(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ): Promise<void> {
    await this.documentsService.withdrawRequest(caseFileId, requestId);
  }

  @AcceptDocument()
  @Post('requested-documents/:requestId/agency-copy')
  @HttpCode(204)
  async receiveAtAgency(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @UploadedFile() file?: UploadedDocument,
  ): Promise<void> {
    await this.documentsService.receiveAtAgency(caseFileId, requestId, file);
  }

  @AcceptDocument()
  @Put('requested-documents/:requestId/agency-copy')
  @HttpCode(204)
  async replaceAgencyCopy(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @UploadedFile() file?: UploadedDocument,
  ): Promise<void> {
    await this.documentsService.replaceAgencyCopy(caseFileId, requestId, file);
  }

  @Post('requested-documents/:requestId/verify')
  @HttpCode(204)
  async verify(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ): Promise<void> {
    await this.documentsService.verify(caseFileId, requestId);
  }

  @Post('requested-documents/:requestId/refuse')
  @HttpCode(204)
  async refuse(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body({ schema: documentRefusalSchema }) { reason }: { reason: string },
  ): Promise<void> {
    await this.documentsService.refuse(caseFileId, requestId, reason);
  }

  @AcceptDocument()
  @Post('provided-documents')
  @HttpCode(204)
  async provide(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @UploadedFile() file?: UploadedDocument,
  ): Promise<void> {
    await this.documentsService.provide(caseFileId, file);
  }

  @Delete('provided-documents/:documentId')
  @HttpCode(204)
  async withdrawProvidedDocument(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ): Promise<void> {
    await this.documentsService.withdrawProvidedDocument(
      caseFileId,
      documentId,
    );
  }

  @PrivateDocument()
  @Get('documents/:documentId/content')
  openDocument(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    return this.documentsService.openForStaff(caseFileId, documentId);
  }

  @Post('upload-links')
  createUploadLink(@Param('caseFileId', ParseUUIDPipe) caseFileId: string) {
    return this.uploadLinksService.createForStaff(caseFileId);
  }

  @Delete('upload-links')
  @HttpCode(204)
  async revokeUploadLinks(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
  ): Promise<void> {
    await this.uploadLinksService.revoke(caseFileId);
  }
}
