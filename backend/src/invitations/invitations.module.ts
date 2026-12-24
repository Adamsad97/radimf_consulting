import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { UserAuthenticationModule } from '../authentication/user-authentication.module.js';
import { UserAccountsModule } from '../user-accounts/user-accounts.module.js';
import { InvitationsController } from './invitations.controller.js';

@Module({
  imports: [ActivityLogModule, UserAuthenticationModule, UserAccountsModule],
  controllers: [InvitationsController],
})
export class InvitationsModule {}
