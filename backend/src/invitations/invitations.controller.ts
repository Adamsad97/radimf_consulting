import {
  Body,
  Controller,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { AccountLinkPurpose } from '../authentication/account-link.entity.js';
import { AccountLinksService } from '../authentication/account-links.service.js';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { getFullName, UserRole } from '../user-accounts/user-account.entity.js';
import {
  UserAccountsService,
  type NewStaffAccount,
} from '../user-accounts/user-accounts.service.js';
import { inviteStaffMemberSchema } from './invitations.schemas.js';

/** Invitations du personnel. Celles des bénéficiaires partent de leur fiche (/beneficiaries). */
@Controller('invitations')
@AllowRoles(UserRole.Administrator)
export class InvitationsController {
  constructor(
    private readonly userAccountsService: UserAccountsService,
    private readonly accountLinksService: AccountLinksService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  /** Le code personnel part seulement par e-mail : il n'est pas montré à l'administrateur. */
  @Post('staff')
  async inviteStaffMember(
    @Body({ schema: inviteStaffMemberSchema }) body: NewStaffAccount,
  ): Promise<{ accountId: string; isInvitationSent: boolean }> {
    const account = await this.userAccountsService.createStaffAccount(body);
    const isInvitationSent =
      await this.accountLinksService.trySendInvitation(account);
    await this.activityLogService.record({
      type: ActivityType.Account,
      action: `Compte ${account.role === UserRole.Agent ? 'agent' : 'administrateur'} créé (${isInvitationSent ? 'invitation envoyée' : "l'invitation n'est pas partie"})`,
      subject: getFullName(account),
    });
    return { accountId: account.id, isInvitationSent };
  }

  @Post('staff/:accountId/resend')
  @HttpCode(204)
  async resendStaffInvitation(
    @Param('accountId', ParseUUIDPipe) accountId: string,
  ): Promise<void> {
    const account =
      await this.userAccountsService.findInvitedStaffMember(accountId);
    if (!account) throw new NotFoundException();
    await this.accountLinksService.sendLink(
      account,
      AccountLinkPurpose.Invitation,
    );
    await this.activityLogService.record({
      type: ActivityType.Account,
      action: 'Invitation renvoyée',
      subject: getFullName(account),
    });
  }
}
