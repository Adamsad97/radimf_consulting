import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import {
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { createInputSchema } from '../validation/create-input-schema.js';
import {
  readSortedPagination,
  readTrimmedText,
  readUuid,
  type SortedPagination,
} from '../validation/readers.js';
import {
  NotificationsService,
  type WrittenNotification,
} from './notifications.service.js';

const notificationPageSchema =
  createInputSchema<SortedPagination>(readSortedPagination);

const writtenNotificationSchema = createInputSchema<WrittenNotification>(
  (fields) => ({
    beneficiaryId: readUuid(fields, 'beneficiaryId'),
    text: readTrimmedText(fields, 'text', 200),
    isEmailed: fields.isEmailed === true,
  }),
);

@Controller()
@AllowRoles(UserRole.Beneficiary, UserRole.Agent)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('notifications')
  @HttpCode(204)
  @AllowRoles(UserRole.Agent)
  async write(
    @Body({ schema: writtenNotificationSchema })
    notification: WrittenNotification,
  ): Promise<void> {
    await this.notificationsService.write(notification);
  }

  @Get('my-notifications')
  findPage(
    @CurrentUser() user: UserAccount,
    @Query({ schema: notificationPageSchema }) page: SortedPagination,
  ) {
    return this.notificationsService.findPage(user.id, page);
  }

  @Post('my-notifications/read-all')
  @HttpCode(204)
  async markAllAsRead(@CurrentUser() user: UserAccount): Promise<void> {
    await this.notificationsService.markAllAsRead(user.id);
  }

  @Post('my-notifications/:notificationId/read')
  @HttpCode(204)
  async markAsRead(
    @CurrentUser() user: UserAccount,
    @Param('notificationId', ParseUUIDPipe) notificationId: string,
  ): Promise<void> {
    await this.notificationsService.markAsRead(user.id, notificationId);
  }
}
