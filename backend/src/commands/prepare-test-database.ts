import { existsSync } from 'node:fs';
import { PasswordHasher } from '@nestjs/authentication';
import { Client } from 'pg';
import { DataSource, In, Like } from 'typeorm';
import {
  AccountLink,
  AccountLinkPurpose,
} from '../authentication/account-link.entity.js';
import { hashSecret } from '../authentication/secret-token.js';
import { SessionEntity } from '../authentication/session.entity.js';
import { SignInChallenge } from '../authentication/sign-in-challenge.entity.js';
import { validateEnvironment } from '../config/environment.js';
import { createDatabaseOptions } from '../database/database-options.js';
import {
  AgentPermission,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';

/**
 * Base des tests du site (`npm run test:e2e` dans frontend) : créée si besoin, migrée, avec quelques comptes fictifs.
 * Le nom doit finir par « _test » : la base de travail n'est jamais touchée.
 */
const TEST_PASSWORD = 'Radimf2026!';
const INVITED_ACCOUNT_ID = '00000000-0000-4000-8000-000000000004';
/** Suit un bénéficiaire : son départ laisse quelqu'un à confier à un autre agent. */
const DEPARTING_AGENT_ID = '00000000-0000-4000-8000-000000000007';
/** Adresses des comptes créés pendant les tests, effacés au lancement suivant. */
const CREATED_ACCOUNT_EMAILS = '%@cree-par-les-tests.exemple';
const TEST_ACCOUNTS: Partial<UserAccount>[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    role: UserRole.Beneficiary,
    firstName: 'Aminata',
    lastName: 'Koné',
    email: 'aminata@exemple.fr',
    phoneNumber: '0600000014',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    role: UserRole.Agent,
    firstName: 'Aïcha',
    lastName: 'Diallo',
    email: 'aicha.d@radimf.exemple',
    staffCode: '48271936D',
    twoFactorEnabled: true,
    agentPermissions: Object.values(AgentPermission),
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    role: UserRole.Administrator,
    firstName: 'Mariam',
    lastName: 'Vidal',
    email: 'admin@radimf.exemple',
    staffCode: '60418257V',
    twoFactorEnabled: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000005',
    role: UserRole.Administrator,
    firstName: 'Lucie',
    lastName: 'Vasseur',
    email: 'lucie.v@radimf.exemple',
    staffCode: '29470631V',
  },
  {
    id: '00000000-0000-4000-8000-000000000006',
    role: UserRole.Agent,
    firstName: 'Karim',
    lastName: 'Mendy',
    email: 'karim.m@radimf.exemple',
    staffCode: '15836024M',
  },
  {
    id: DEPARTING_AGENT_ID,
    role: UserRole.Agent,
    firstName: 'Fatou',
    lastName: 'Sow',
    email: 'fatou.s@radimf.exemple',
    staffCode: '72950318S',
  },
  {
    id: '00000000-0000-4000-8000-000000000008',
    role: UserRole.Beneficiary,
    status: UserAccountStatus.Invited,
    firstName: 'Moussa',
    lastName: 'Traoré',
    phoneNumber: '0600000022',
    referentAgentId: DEPARTING_AGENT_ID,
  },
  {
    id: INVITED_ACCOUNT_ID,
    role: UserRole.Beneficiary,
    status: UserAccountStatus.Invited,
    firstName: 'Marie',
    lastName: 'Laurent',
    email: 'marie@exemple.fr',
  },
];
/** Liens d'invitation connus des tests. */
const VALID_LINK_TOKEN = 'test-invitation';
const EXPIRED_LINK_TOKEN = 'test-invitation-expired';
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

if (existsSync('.env')) process.loadEnvFile('.env');
const databaseName = process.env.DATABASE_NAME ?? '';
if (!/^[a-z0-9_]+_test$/.test(databaseName)) {
  console.error('DATABASE_NAME doit finir par « _test ».');
  process.exit(1);
}

const environment = validateEnvironment(process.env);

async function createDatabase(): Promise<void> {
  const client = new Client({
    host: environment.DATABASE_HOST,
    port: environment.DATABASE_PORT,
    user: environment.DATABASE_USER,
    password: environment.DATABASE_PASSWORD,
    database: 'postgres',
  });
  await client.connect();
  try {
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [databaseName],
    );
    if (!rowCount) await client.query(`CREATE DATABASE ${databaseName}`);
  } finally {
    await client.end();
  }
}

/** Remet les comptes de test dans leur état de départ, sans session ouverte. */
async function resetTestAccounts(dataSource: DataSource): Promise<void> {
  const userAccountId = In(TEST_ACCOUNTS.map(({ id }) => id));
  await dataSource
    .getRepository(SessionEntity)
    .delete({ userId: userAccountId });
  await dataSource.getRepository(SignInChallenge).delete({ userAccountId });
  await dataSource.getRepository(AccountLink).delete({ userAccountId });

  const passwordHash = await new PasswordHasher().hash(TEST_PASSWORD);
  const accountRepository = dataSource.getRepository(UserAccount);
  await accountRepository.delete({ email: Like(CREATED_ACCOUNT_EMAILS) });
  await accountRepository.save(
    TEST_ACCOUNTS.map((account) =>
      accountRepository.create({
        status: UserAccountStatus.Active,
        twoFactorEnabled: false,
        agentPermissions: [],
        substituteAccountId: null,
        suspensionReason: null,
        suspendedAt: null,
        passwordHash:
          account.status === UserAccountStatus.Invited ? null : passwordHash,
        ...account,
      }),
    ),
  );
  await dataSource.getRepository(AccountLink).insert(
    [
      { token: VALID_LINK_TOKEN, lifetimeInDays: 7 },
      { token: EXPIRED_LINK_TOKEN, lifetimeInDays: -1 },
    ].map(({ token, lifetimeInDays }) => ({
      tokenHash: hashSecret(token),
      userAccountId: INVITED_ACCOUNT_ID,
      purpose: AccountLinkPurpose.Invitation,
      expiresAt: new Date(Date.now() + lifetimeInDays * DAY_IN_MILLISECONDS),
    })),
  );
}

await createDatabase();
const dataSource = await new DataSource(
  createDatabaseOptions(environment),
).initialize();
try {
  await dataSource.runMigrations();
  await resetTestAccounts(dataSource);
} finally {
  await dataSource.destroy();
}
