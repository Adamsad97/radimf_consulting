import { randomInt } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type FindOptionsWhere, type Repository } from 'typeorm';
import { findViolatedConstraint } from '../database/find-violated-constraint.js';
import { normalizeEmail } from './account-identifiers.js';
import {
  UserAccount,
  UserAccountStatus,
  UserRole,
} from './user-account.entity.js';

export type NewUserAccount = Pick<
  UserAccount,
  'firstName' | 'lastName' | 'email'
> &
  Partial<
    Pick<
      UserAccount,
      'phoneNumber' | 'passwordHash' | 'status' | 'agentPermissions'
    >
  >;
export type NewStaffAccount = NewUserAccount & {
  role: UserRole.Agent | UserRole.Administrator;
};

/** 8 chiffres au hasard et la première lettre du nom de famille, sans accent. */
function generateStaffCode(lastName: string): string {
  const firstLetter =
    lastName
      .normalize('NFD')
      .replace(/[^A-Za-z]/g, '')
      .charAt(0)
      .toUpperCase() || 'X';
  return `${String(randomInt(100_000_000)).padStart(8, '0')}${firstLetter}`;
}

@Injectable()
export class UserAccountsService {
  constructor(
    @InjectRepository(UserAccount)
    private readonly userAccountRepository: Repository<UserAccount>,
  ) {}

  findActiveAccount(id: string): Promise<UserAccount | null> {
    return this.userAccountRepository.findOneBy({
      id,
      status: UserAccountStatus.Active,
    });
  }

  async recordSignIn(id: string): Promise<void> {
    await this.userAccountRepository.update(
      { id },
      { lastSignedInAt: new Date() },
    );
  }

  async setTwoFactorEnabled(
    id: string,
    twoFactorEnabled: boolean,
  ): Promise<void> {
    await this.userAccountRepository.update({ id }, { twoFactorEnabled });
  }

  findInvitedAccount(id: string): Promise<UserAccount | null> {
    return this.userAccountRepository.findOneBy({
      id,
      status: UserAccountStatus.Invited,
    });
  }

  async createBeneficiaryAccount(
    newAccount: NewUserAccount,
  ): Promise<UserAccount> {
    try {
      return await this.userAccountRepository.save(
        this.userAccountRepository.create({
          ...newAccount,
          role: UserRole.Beneficiary,
        }),
      );
    } catch (error) {
      const constraint = findViolatedConstraint(error);
      if (constraint === 'user_accounts_beneficiary_email_unique')
        throw new ConflictException('Email already used');
      if (constraint === 'user_accounts_beneficiary_phone_number_unique')
        throw new ConflictException('Phone number already used');
      throw error;
    }
  }

  /** Bénéficiaire : e-mail ou téléphone, déjà normalisés. */
  findBeneficiaryWithPassword(emailOrPhoneNumber: string) {
    const identifier = emailOrPhoneNumber.includes('@')
      ? { email: emailOrPhoneNumber }
      : { phoneNumber: emailOrPhoneNumber };
    return this.findWithPassword({ ...identifier, role: UserRole.Beneficiary });
  }

  findStaffMemberWithPassword(staffCode: string) {
    return this.findWithPassword({ staffCode });
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.userAccountRepository.update({ id }, { passwordHash });
  }

  async createStaffAccount(newAccount: NewStaffAccount): Promise<UserAccount> {
    const email = normalizeEmail(newAccount.email);
    if (!email) throw new Error('Invalid email address.');
    try {
      return await this.userAccountRepository.save(
        this.userAccountRepository.create({
          ...newAccount,
          email,
          staffCode: generateStaffCode(newAccount.lastName),
          twoFactorEnabled: true,
        }),
      );
    } catch (error) {
      // Code déjà attribué (rare) : un autre est tiré.
      if (findViolatedConstraint(error) === 'user_accounts_staff_code_unique')
        return this.createStaffAccount(newAccount);
      throw error;
    }
  }

  /** Le mot de passe haché est rendu à part : il ne circule jamais avec le compte. */
  private async findWithPassword(
    criteria: FindOptionsWhere<UserAccount>,
  ): Promise<{ account: UserAccount; passwordHash: string | null } | null> {
    const account = await this.userAccountRepository
      .createQueryBuilder('account')
      .addSelect('account.passwordHash')
      .where(criteria)
      .getOne();
    if (!account) return null;
    const { passwordHash } = account;
    return {
      account: Object.assign(account, { passwordHash: undefined }),
      passwordHash,
    };
  }
}
