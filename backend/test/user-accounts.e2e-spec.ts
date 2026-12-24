import { ConfigModule } from '@nestjs/config';
import { DataSource, type QueryRunner } from 'typeorm';
import { validateEnvironment } from '../src/config/environment.js';
import { createDatabaseOptions } from '../src/database/database-options.js';
import {
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../src/user-accounts/user-account.entity.js';

const beneficiary = {
  role: UserRole.Beneficiary,
  firstName: 'Aminata',
  lastName: 'K.',
  email: 'aminata@example.org',
  phoneNumber: '0612345614',
};
const agent = {
  role: UserRole.Agent,
  firstName: 'Aïcha',
  lastName: 'D.',
  email: 'aicha@example.org',
  staffCode: '48271936D',
};

/** Règles garanties par la base elle-même. Chaque test est annulé à la fin : rien n'est gardé. */
describe('user_accounts table', () => {
  let dataSource: DataSource;
  let queryRunner: QueryRunner;

  const saveAccount = (account: Partial<UserAccount>) =>
    queryRunner.manager.save(queryRunner.manager.create(UserAccount, account));

  beforeAll(async () => {
    await ConfigModule.forRoot(); // charge .env
    dataSource = await new DataSource(
      createDatabaseOptions(validateEnvironment(process.env)),
    ).initialize();
  });
  beforeEach(async () => {
    queryRunner = dataSource.createQueryRunner();
    await queryRunner.startTransaction();
  });
  afterEach(async () => {
    await queryRunner.rollbackTransaction();
    await queryRunner.release();
  });
  afterAll(() => dataSource.destroy());

  it('creates an invited account and never reads the password hash by default', async () => {
    const { id } = await saveAccount({ ...beneficiary, passwordHash: 'hash' });
    const account = await queryRunner.manager.findOneByOrFail(UserAccount, {
      id,
    });
    expect(account.status).toBe(UserAccountStatus.Invited);
    expect(account.passwordHash).toBeUndefined();
  });

  it('accepts beneficiaries without an email who share a phone number', async () => {
    await saveAccount({ ...beneficiary, email: null });
    await expect(
      saveAccount({ ...beneficiary, email: null }),
    ).resolves.toBeDefined();
  });

  it('accepts the same email for a beneficiary and a staff member', async () => {
    await saveAccount(beneficiary);
    await expect(
      saveAccount({ ...agent, email: beneficiary.email }),
    ).resolves.toBeDefined();
  });

  it.each([
    [
      'two beneficiaries with the same email',
      { ...beneficiary, phoneNumber: null },
      'user_accounts_beneficiary_email_unique',
    ],
    [
      'a staff member without an email',
      { ...agent, email: null },
      'user_accounts_email_required_to_sign_in',
    ],
    [
      'a beneficiary with a password and no email',
      { ...beneficiary, email: null, passwordHash: 'hash' },
      'user_accounts_email_required_to_sign_in',
    ],
    [
      'a beneficiary with a staff code',
      {
        ...beneficiary,
        email: 'other@example.org',
        phoneNumber: null,
        staffCode: '12345678K',
      },
      'user_accounts_staff_code_matches_role',
    ],
    [
      'a staff member without a staff code',
      { ...agent, staffCode: null },
      'user_accounts_staff_code_matches_role',
    ],
    [
      'an invalid staff code',
      { ...agent, staffCode: '1234D' },
      'user_accounts_staff_code_format',
    ],
    [
      'an email with capital letters',
      { ...agent, email: 'Aicha@example.org' },
      'user_accounts_email_lowercase',
    ],
    [
      'an unformatted phone number',
      { ...agent, phoneNumber: '061234' },
      'user_accounts_phone_number_format',
    ],
    [
      'an active account without a password',
      { ...agent, status: UserAccountStatus.Active },
      'user_accounts_active_has_password',
    ],
  ])('refuses %s', async (_description, account, constraint) => {
    await saveAccount(beneficiary);
    await expect(saveAccount(account)).rejects.toMatchObject({
      driverError: { constraint },
    });
  });

  it('refuses two staff members with the same staff code', async () => {
    await saveAccount(agent);
    await expect(
      saveAccount({ ...agent, email: 'other@example.org' }),
    ).rejects.toMatchObject({
      driverError: { constraint: 'user_accounts_staff_code_unique' },
    });
  });
});
