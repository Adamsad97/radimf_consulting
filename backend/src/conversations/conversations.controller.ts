import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import {
  AcceptDocument,
  PrivateDocument,
  type UploadedDocument,
} from '../documents/accept-document.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import type { Pagination } from '../validation/readers.js';
import {
  conversationPageSchema,
  newConversationSchema,
  newMessageSchema,
  type NewConversation,
  type NewMessage,
} from './conversations.schemas.js';
import { ConversationsService } from './conversations.service.js';

/** Mêmes routes pour un agent et un bénéficiaire : `isMine` distingue les deux côtés. */
@Controller('conversations')
@AllowRoles(UserRole.Beneficiary, UserRole.Agent)
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get()
  findPage(@Query({ schema: conversationPageSchema }) page: Pagination) {
    return this.conversationsService.findPage(page);
  }

  @Get('unread-count')
  countUnread() {
    return this.conversationsService.countUnread();
  }

  @Get(':conversationId')
  findOne(@Param('conversationId', ParseUUIDPipe) conversationId: string) {
    return this.conversationsService.findOne(conversationId);
  }

  @Post()
  start(
    @Body({ schema: newConversationSchema }) newConversation: NewConversation,
  ) {
    return this.conversationsService.start(newConversation);
  }

  @AcceptDocument()
  @Post(':conversationId/messages')
  @HttpCode(204)
  async send(
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Body({ schema: newMessageSchema }) newMessage: NewMessage,
    @UploadedFile() file?: UploadedDocument,
  ): Promise<void> {
    await this.conversationsService.send(conversationId, newMessage, file);
  }

  @Post(':conversationId/read')
  @HttpCode(204)
  async markAsRead(
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
  ): Promise<void> {
    await this.conversationsService.markAsRead(conversationId);
  }

  @PrivateDocument()
  @Get(':conversationId/messages/:messageId/attachment')
  openAttachment(
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
  ) {
    return this.conversationsService.openAttachment(conversationId, messageId);
  }
}
