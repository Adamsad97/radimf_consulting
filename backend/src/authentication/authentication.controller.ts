import { CurrentUser, Public, SignInService } from '@nestjs/authentication';
import { Body, Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import { minutes, SkipThrottle, Throttle } from '@nestjs/throttler';
import type { UserAccount } from '../user-accounts/user-account.entity.js';
import {
  checkLinkSchema,
  forgotPasswordSchema,
  readTargetedAccount,
  resendCodeSchema,
  setPasswordSchema,
  signInSchema,
  twoFactorSchema,
  verifyCodeSchema,
  type AccountIdentifier,
  type CheckLinkBody,
  type ResendCodeBody,
  type SetPasswordBody,
  type SignInBody,
  type VerifyCodeBody,
} from './authentication.schemas.js';
import { AccountLinksService } from './account-links.service.js';
import { AuthenticationService } from './authentication.service.js';

const toAccountResponse = ({ id, role, firstName, lastName }: UserAccount) => ({
  id,
  role,
  firstName,
  lastName,
});

@Controller('authentication')
export class AuthenticationController {
  constructor(
    private readonly authenticationService: AuthenticationService,
    private readonly accountLinksService: AccountLinksService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 30, ttl: minutes(15) } })
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body({ schema: signInSchema }) body: SignInBody) {
    const result = await this.authenticationService.signIn(body);
    return result.status === 'signed-in'
      ? { ...result, account: toAccountResponse(result.account) }
      : result;
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: minutes(15) } })
  @Post('verify-code')
  @HttpCode(200)
  async verifyCode(@Body({ schema: verifyCodeSchema }) body: VerifyCodeBody) {
    return {
      status: 'signed-in',
      account: toAccountResponse(
        await this.authenticationService.verifyCode(body),
      ),
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: minutes(15) } })
  @Post('resend-code')
  @HttpCode(200)
  resendCode(
    @Body({ schema: resendCodeSchema }) { challengeToken }: ResendCodeBody,
  ) {
    return this.authenticationService.resendCode(challengeToken);
  }

  /** Même réponse que le compte existe ou non. 3 demandes par compte en 15 minutes, quelle que soit l'adresse IP. */
  @Public()
  @Throttle({
    default: { limit: 10, ttl: minutes(15) },
    account: { limit: 3, ttl: minutes(15), getTracker: readTargetedAccount },
  })
  @Post('forgot-password')
  @HttpCode(204)
  requestPasswordReset(
    @Body({ schema: forgotPasswordSchema }) body: AccountIdentifier,
  ): void {
    this.authenticationService.requestPasswordReset(body);
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: minutes(15) } })
  @Post('check-link')
  @HttpCode(200)
  async checkLink(
    @Body({ schema: checkLinkSchema }) { token, purpose }: CheckLinkBody,
  ) {
    const result = await this.accountLinksService.checkLink(token, purpose);
    return result.status === 'valid'
      ? { status: result.status, account: toAccountResponse(result.account) }
      : result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: minutes(15) } })
  @Post('set-password')
  @HttpCode(204)
  async setPassword(
    @Body({ schema: setPasswordSchema }) body: SetPasswordBody,
  ): Promise<void> {
    await this.accountLinksService.setPassword(body);
  }

  /** Lue par le site à chaque page : les personnes d'une même agence partagent une adresse IP. */
  @SkipThrottle({ default: true })
  @Get('me')
  getCurrentAccount(@CurrentUser() account: UserAccount) {
    const { agentPermissions, twoFactorEnabled } = account;
    return {
      ...toAccountResponse(account),
      agentPermissions,
      twoFactorEnabled,
    };
  }

  /** Chacun règle le code par e-mail pour son propre compte. */
  @Put('two-factor')
  @HttpCode(204)
  async setTwoFactorEnabled(
    @CurrentUser() account: UserAccount,
    @Body({ schema: twoFactorSchema }) { isEnabled }: { isEnabled: boolean },
  ): Promise<void> {
    await this.authenticationService.setTwoFactorEnabled(account, isEnabled);
  }

  /** Publique : se déconnecter sans session (expirée, déjà fermée) n'est pas une erreur. */
  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut(): Promise<void> {
    await this.signInService.signOut();
  }
}
