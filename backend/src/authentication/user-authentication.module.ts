import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { MessageTemplatesModule } from '../message-templates/message-templates.module.js';
import { UserAccountsModule } from '../user-accounts/user-accounts.module.js';
import { AccountLinksService } from './account-links.service.js';
import { AuthenticationController } from './authentication.controller.js';
import { AuthenticationService } from './authentication.service.js';
import { SessionAuthenticationProvider } from './session-authentication.provider.js';
import { SessionEntity } from './session.entity.js';
import { DatabaseSessionStore } from './session.store.js';
import { SignInChallenge } from './sign-in-challenge.entity.js';
import { SignInChallengesService } from './sign-in-challenges.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([SessionEntity, SignInChallenge]),
    ActivityLogModule,
    MessageTemplatesModule,
    UserAccountsModule,
  ],
  controllers: [AuthenticationController],
  exports: [AccountLinksService],
  providers: [
    AccountLinksService,
    AuthenticationService,
    SignInChallengesService,
    SessionAuthenticationProvider,
    DatabaseSessionStore,
  ],
})
export class UserAuthenticationModule {}
