import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import {
  isStaff,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: UserAccount;
    /** Activité précédente : `lastActiveAt` est déjà renouvelé quand `validate()` est appelé. */
    sessionExtra: { previousActivityAt: Date };
  }
}

/** Le personnel accède aux dossiers : sa session se ferme après 30 minutes sans activité. */
export const STAFF_IDLE_LIMIT_IN_MILLISECONDS = 30 * 60 * 1000;

/** Relit le compte à chaque requête : une suspension ou une désactivation coupe l'accès aussitôt. */
@Injectable()
export class SessionAuthenticationProvider extends SessionCookieProvider<UserAccount> {
  constructor(
    private readonly userAccountsService: UserAccountsService,
    authenticationRegistry: AuthenticationRegistry,
  ) {
    super();
    authenticationRegistry.registerProvider(this);
  }

  /** Renvoyer null supprime la session. */
  async validate({
    userId,
    lastActiveAt,
    extra,
  }: SessionRecord): Promise<UserAccount | null> {
    const account = await this.userAccountsService.findActiveAccount(userId);
    const idleTime =
      Date.now() - (extra?.previousActivityAt ?? lastActiveAt).getTime();
    return account &&
      isStaff(account) &&
      idleTime > STAFF_IDLE_LIMIT_IN_MILLISECONDS
      ? null
      : account;
  }
}
