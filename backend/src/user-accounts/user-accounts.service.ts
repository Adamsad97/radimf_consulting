import { randomInt } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  IsNull,
  Not,
  type FindOptionsWhere,
  type EntityManager,
  type Repository,
} from 'typeorm';
import { findViolatedConstraint } from '../database/find-violated-constraint.js';
import { normalizeEmail } from './account-identifiers.js';
import {
  UserAccount,
  UserAccountStatus,
  UserRole,
} from './user-account.entity.js';

export type NewStaffAccount = Pick<UserAccount, 'firstName' | 'lastName'> &
  Partial<
    Pick<
      UserAccount,
      'phoneNumber' | 'passwordHash' | 'status' | 'agentPermissions'
    >
  > & {
    email: string;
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

  findActiveAgents(
    manager: EntityManager = this.userAccountRepository.manager,
  ): Promise<UserAccount[]> {
    return manager.find(UserAccount, {
      where: { role: UserRole.Agent, status: UserAccountStatus.Active },
      order: { firstName: 'ASC', lastName: 'ASC' },
    });
  }

  /** Verrouillé en lecture : l'agent ne peut pas être suspendu avant la fin de l'opération. */
  async lockActiveAgent(
    id: string,
    manager: EntityManager,
  ): Promise<UserAccount> {
    const agent = await manager.findOne(UserAccount, {
      where: { id, role: UserRole.Agent, status: UserAccountStatus.Active },
      lock: { mode: 'pessimistic_read' },
    });
    if (!agent) throw new ConflictException('The agent must be active');
    return agent;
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

  findInvitedStaffMember(id: string): Promise<UserAccount | null> {
    return this.userAccountRepository.findOneBy({
      id,
      status: UserAccountStatus.Invited,
      staffCode: Not(IsNull()),
    });
  }

  /** E-mail ou téléphone, déjà normalisés. Un numéro partagé par plusieurs comptes ne suffit pas : il faut alors l'e-mail. */
  async findBeneficiaryWithPassword(emailOrPhoneNumber: string) {
    if (emailOrPhoneNumber.includes('@'))
      return this.findWithPassword({
        email: emailOrPhoneNumber,
        role: UserRole.Beneficiary,
      });
    const accounts = await this.userAccountRepository.find({
      where: {
        phoneNumber: emailOrPhoneNumber,
        role: UserRole.Beneficiary,
        passwordHash: Not(IsNull()),
      },
      take: 2,
    });
    return accounts.length === 1
      ? this.findWithPassword({ id: accounts[0].id })
      : null;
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
