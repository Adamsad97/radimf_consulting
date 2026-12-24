import {
  applyDecorators,
  Injectable,
  SetMetadata,
  UseGuards,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type {
  UserAccount,
  UserRole,
} from '../user-accounts/user-account.entity.js';

const ALLOWED_ROLES_KEY = 'allowedRoles';

@Injectable()
class AllowedRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowedRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ALLOWED_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: UserAccount }>();
    return user !== undefined && allowedRoles.includes(user.role);
  }
}

/** Réserve une route à certains rôles ; sur une méthode, remplace les rôles du contrôleur. */
export const AllowRoles = (...roles: UserRole[]) =>
  applyDecorators(
    SetMetadata(ALLOWED_ROLES_KEY, roles),
    UseGuards(AllowedRolesGuard),
  );
