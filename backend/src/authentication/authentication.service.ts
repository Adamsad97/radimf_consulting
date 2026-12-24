import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { EmailsService, toEmailRecipient } from '../emails/emails.service.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { createSignInCodeEmail } from '../mail/account-emails.js';
import { maskEmail } from '../user-accounts/account-identifiers.js';
import {
  getFullName,
  requireEmail,
  UserAccountStatus,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';
import { AccountLinkPurpose } from './account-link.entity.js';
import { AccountLinksService } from './account-links.service.js';
import type {
  AccountIdentifier,
  SignInBody,
  VerifyCodeBody,
} from './authentication.schemas.js';
import {
  CODE_LIFETIME_IN_MINUTES,
  SignInChallengesService,
} from './sign-in-challenges.service.js';

export type SignInResult =
  | { status: 'signed-in'; account: UserAccount }
  | { status: 'code-required'; challengeToken: string; maskedEmail: string };

@Injectable()
export class AuthenticationService {
  private readonly logger = new Logger(AuthenticationService.name);

  constructor(
    private readonly userAccountsService: UserAccountsService,
    private readonly signInChallengesService: SignInChallengesService,
    private readonly passwordHasher: PasswordHasher,
    private readonly signInService: SignInService,
    private readonly emailsService: EmailsService,
    private readonly accountLinksService: AccountLinksService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async signIn({
    audience,
    identifier,
    password,
  }: SignInBody): Promise<SignInResult> {
    const account = await this.verifyPassword(
      password,
      await this.findAccountWithPassword({ audience, identifier }),
    );
    if (!account.twoFactorEnabled)
      return {
        status: 'signed-in',
        account: await this.openSession(account, 'password'),
      };

    return this.sendCode(account);
  }

  /** Nouveau code sans ressaisir le mot de passe : le précédent n'est plus valable. */
  async resendCode(challengeToken: string): Promise<SignInResult> {
    const accountId =
      await this.signInChallengesService.findAccountId(challengeToken);
    const account =
      accountId &&
      (await this.userAccountsService.findActiveAccount(accountId));
    if (!account) throw new UnauthorizedException('Expired sign-in');
    return this.sendCode(account);
  }

  async verifyCode({
    challengeToken,
    code,
  }: VerifyCodeBody): Promise<UserAccount> {
    const accountId = await this.signInChallengesService.verifyCode(
      challengeToken,
      code,
    );
    // Le compte a pu être suspendu depuis la saisie du mot de passe.
    const account =
      accountId &&
      (await this.userAccountsService.findActiveAccount(accountId));
    if (!account) throw new UnauthorizedException('Invalid or expired code');
    return this.openSession(account, 'email-code');
  }

  /** Traitée après la réponse : sa durée révélerait si le compte existe. */
  requestPasswordReset(accountIdentifier: AccountIdentifier): void {
    this.sendPasswordResetLink(accountIdentifier).catch((error: unknown) =>
      this.logger.error('Password reset link not sent', error),
    );
  }

  private async sendPasswordResetLink(
    accountIdentifier: AccountIdentifier,
  ): Promise<void> {
    const account = (await this.findAccountWithPassword(accountIdentifier))
      ?.account;
    if (account?.status !== UserAccountStatus.Active) return;
    await this.accountLinksService.sendLink(
      account,
      AccountLinkPurpose.PasswordReset,
    );
    await this.activityLogService.record({
      type: ActivityType.SignIn,
      action: 'Mot de passe oublié : lien de réinitialisation demandé',
      author: account,
    });
  }

  private async sendCode(account: UserAccount): Promise<SignInResult> {
    const { token, code } = await this.signInChallengesService.createChallenge(
      account.id,
    );
    await this.emailsService.send({
      type: 'sign-in-code',
      recipient: toEmailRecipient(account),
      ...createSignInCodeEmail(account, code, CODE_LIFETIME_IN_MINUTES),
      secrets: [code],
    });
    return {
      status: 'code-required',
      challengeToken: token,
      maskedEmail: maskEmail(requireEmail(account)),
    };
  }

  private findAccountWithPassword({ audience, identifier }: AccountIdentifier) {
    return audience === 'staff'
      ? this.userAccountsService.findStaffMemberWithPassword(identifier)
      : this.userAccountsService.findBeneficiaryWithPassword(identifier);
  }

  /** Même réponse et même durée dans tous les cas : on ne révèle pas si le compte existe, ni s'il est suspendu. */
  private async verifyPassword(
    password: string,
    found: { account: UserAccount; passwordHash: string | null } | null,
  ): Promise<UserAccount> {
    const isPasswordValid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    if (
      !isPasswordValid ||
      !found?.passwordHash ||
      found.account.status !== UserAccountStatus.Active
    ) {
      if (found) this.recordFailedSignIn(found.account);
      throw new UnauthorizedException('Invalid identifier or password');
    }
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.userAccountsService.updatePasswordHash(
        found.account.id,
        await this.passwordHasher.hash(password),
      );
    }
    return found.account;
  }

  async setTwoFactorEnabled(
    account: UserAccount,
    isEnabled: boolean,
  ): Promise<void> {
    await this.userAccountsService.setTwoFactorEnabled(account.id, isEnabled);
    await this.activityLogService.record({
      type: ActivityType.SignIn,
      action: `Double authentification ${isEnabled ? 'activée' : 'désactivée'}`,
    });
  }

  /** Inscrit sans attendre : la durée de la réponse révélerait que le compte existe. */
  private recordFailedSignIn(account: UserAccount): void {
    this.activityLogService
      .record({
        type: ActivityType.SignIn,
        action: 'Échec de connexion',
        subject: getFullName(account),
      })
      .catch((error: unknown) =>
        this.logger.error('Failed sign-in not recorded', error),
      );
  }

  private async openSession(
    account: UserAccount,
    method: string,
  ): Promise<UserAccount> {
    await this.signInService.signIn(account.id, { method });
    await this.userAccountsService.recordSignIn(account.id);
    await this.activityLogService.record({
      type: ActivityType.SignIn,
      action: 'Connexion réussie',
      author: account,
    });
    return account;
  }
}
