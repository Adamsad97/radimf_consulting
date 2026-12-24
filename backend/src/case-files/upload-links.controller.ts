import { Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  HttpCode,
  Injectable,
  Post,
  Req,
  UnauthorizedException,
  UploadedFile,
  UseGuards,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { minutes, Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import {
  AcceptDocument,
  type UploadedDocument,
} from '../documents/accept-document.decorator.js';
import { CaseFileDocumentsService } from './case-file-documents.service.js';
import {
  documentUploadSchema,
  linkCodeSchema,
  linkTokenSchema,
} from './case-files.schemas.js';
import type { UploadLink } from './upload-link.entity.js';
import { UploadLinksService } from './upload-links.service.js';

/** En-tête qui porte le jeton remis une fois le code vérifié. */
const ACCESS_HEADER = 'x-upload-access';
type UploadRequest = Request & { uploadLink: UploadLink };

/** Vérifié avant de lire le fichier : un inconnu ne peut pas en faire charger en mémoire. */
@Injectable()
export class UploadAccessGuard implements CanActivate {
  constructor(private readonly uploadLinksService: UploadLinksService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<UploadRequest>();
    const accessToken = request.header(ACCESS_HEADER);
    const uploadLink = accessToken
      ? await this.uploadLinksService.findAccessible(accessToken)
      : null;
    if (!uploadLink)
      throw new UnauthorizedException('Invalid or expired upload access');
    request.uploadLink = uploadLink;
    return true;
  }
}

/** Page « Envoyer mes documents » ouverte depuis un lien sécurisé, sans compte. */
@Public()
@Controller('upload-links')
export class UploadLinksController {
  constructor(
    private readonly uploadLinksService: UploadLinksService,
    private readonly documentsService: CaseFileDocumentsService,
  ) {}

  @Post('check')
  @HttpCode(200)
  check(@Body({ schema: linkTokenSchema }) { token }: { token: string }) {
    return this.uploadLinksService.check(token);
  }

  @Throttle({ default: { limit: 5, ttl: minutes(15) } })
  @Post('send-code')
  @HttpCode(204)
  async sendCode(
    @Body({ schema: linkTokenSchema }) { token }: { token: string },
  ): Promise<void> {
    await this.uploadLinksService.sendCode(token);
  }

  @Throttle({ default: { limit: 20, ttl: minutes(15) } })
  @Post('verify-code')
  @HttpCode(200)
  verifyCode(
    @Body({ schema: linkCodeSchema })
    { token, code }: { token: string; code: string },
  ) {
    return this.uploadLinksService.verifyCode(token, code);
  }

  /** Un document par appel, puis « finish ». */
  @UseGuards(UploadAccessGuard)
  @AcceptDocument()
  @Post('documents')
  @HttpCode(204)
  async sendDocument(
    @Req() { uploadLink }: UploadRequest,
    @Body({ schema: documentUploadSchema })
    { requestedDocumentId }: { requestedDocumentId?: string },
    @UploadedFile() file?: UploadedDocument,
  ): Promise<void> {
    await this.documentsService.receiveFromLink(
      uploadLink,
      requestedDocumentId,
      file,
    );
  }

  @UseGuards(UploadAccessGuard)
  @Post('finish')
  @HttpCode(204)
  async finish(@Req() { uploadLink }: UploadRequest): Promise<void> {
    await this.uploadLinksService.finish(uploadLink);
  }
}
