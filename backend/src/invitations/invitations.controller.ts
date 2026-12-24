import { CurrentUser } from '@nestjs/authentication';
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
import {
  getFullName,
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import type { ContactDetails } from '../user-accounts/read-contact-details.js';
import {
  UserAccountsService,
  type NewStaffAccount,
} from '../user-accounts/user-accounts.service.js';
import {
  inviteBeneficiarySchema,
  inviteStaffMemberSchema,
} from './invitations.schemas.js';

const ROLE_LABELS: Record<UserRole, string> = {
  agent: 'agent',
  administrator: 'administrateur',
  beneficiary: 'bénéficiaire',
};

@Controller('invitations')
@AllowRoles(UserRole.Agent, UserRole.Administrator)
export class InvitationsController {
  constructor(
    private readonly userAccountsService: UserAccountsService,
    private readonly accountLinksService: AccountLinksService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  @Post('beneficiaries')
  async inviteBeneficiary(
    @Body({ schema: inviteBeneficiarySchema }) body: ContactDetails,
  ) {
    return this.sendFirstInvitation(
      await this.userAccountsService.createBeneficiaryAccount(body),
    );
  }

  /** Le code personnel part seulement par e-mail : il n'est pas montré à l'administrateur. */
  @AllowRoles(UserRole.Administrator)
  @Post('staff')
  async inviteStaffMember(
    @Body({ schema: inviteStaffMemberSchema }) body: NewStaffAccount,
  ) {
    return this.sendFirstInvitation(
      await this.userAccountsService.createStaffAccount(body),
    );
  }

  @Post(':accountId/resend')
  @HttpCode(204)
  async resendInvitation(
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @CurrentUser() sender: UserAccount,
  ): Promise<void> {
    const account =
      await this.userAccountsService.findInvitedAccount(accountId);
    // Un agent n'invite que des bénéficiaires.
    if (
      !account ||
      (sender.role === UserRole.Agent && account.role !== UserRole.Beneficiary)
    )
      throw new NotFoundException();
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

  private async sendFirstInvitation(
    account: UserAccount,
  ): Promise<{ accountId: string; isInvitationSent: boolean }> {
    const isInvitationSent =
      await this.accountLinksService.trySendInvitation(account);
    await this.activityLogService.record({
      type: ActivityType.Account,
      action: `Compte ${ROLE_LABELS[account.role]} créé (${isInvitationSent ? 'invitation envoyée' : "l'invitation n'est pas partie"})`,
      subject: getFullName(account),
    });
    return { accountId: account.id, isInvitationSent };
  }
}
