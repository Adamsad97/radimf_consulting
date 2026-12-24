import {
  CurrentSession,
  CurrentUser,
  type SessionRecord,
} from '@nestjs/authentication';
import { Controller, Delete, Get, HttpCode, Param } from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import {
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { SessionsService } from './sessions.service.js';

@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  findOwnSessions(
    @CurrentUser() account: UserAccount,
    @CurrentSession() currentSession: SessionRecord,
  ) {
    return this.sessionsService.findOwnSessions(account, currentSession.id);
  }

  @Delete('others')
  @HttpCode(204)
  async closeOtherSessions(
    @CurrentUser() account: UserAccount,
    @CurrentSession() currentSession: SessionRecord,
  ): Promise<void> {
    await this.sessionsService.closeOtherSessions(account, currentSession.id);
  }

  @AllowRoles(UserRole.Administrator)
  @Get('staff')
  findStaffSessions(@CurrentSession() currentSession: SessionRecord) {
    return this.sessionsService.findStaffSessions(currentSession.id);
  }

  @AllowRoles(UserRole.Administrator)
  @Delete('staff/:sessionId')
  @HttpCode(204)
  async closeStaffSession(
    @Param('sessionId') sessionId: string,
  ): Promise<void> {
    await this.sessionsService.closeStaffSession(sessionId);
  }

  @Delete(':sessionId')
  @HttpCode(204)
  async closeOwnSession(
    @CurrentUser() account: UserAccount,
    @Param('sessionId') sessionId: string,
  ): Promise<void> {
    await this.sessionsService.closeOwnSession(account, sessionId);
  }
}
