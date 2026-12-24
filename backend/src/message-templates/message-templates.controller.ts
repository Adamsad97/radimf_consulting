import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Put,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import { isMessageTemplateKey } from './message-template-definitions.js';
import { MessageTemplatesService } from './message-templates.service.js';

@Controller('message-templates')
@AllowRoles(UserRole.Administrator)
export class MessageTemplatesController {
  constructor(
    private readonly messageTemplatesService: MessageTemplatesService,
  ) {}

  @Get()
  findAll() {
    return this.messageTemplatesService.findAll();
  }

  @Put(':key')
  @HttpCode(204)
  async update(
    @Param('key') key: string,
    @Body() body: unknown,
  ): Promise<void> {
    if (!isMessageTemplateKey(key)) throw new NotFoundException();
    await this.messageTemplatesService.update(key, body);
  }
}
