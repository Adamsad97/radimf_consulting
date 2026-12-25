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
import { Appointment } from '../appointments/appointment.entity.js';
import { Absence } from '../availability/absence.entity.js';
import { BlockedSlot } from '../availability/blocked-slot.entity.js';
import { WorkWeek } from '../availability/work-week.entity.js';
import { CaseFileType } from '../case-file-types/case-file-type.entity.js';
import { CaseFile } from '../case-files/case-file.entity.js';
import { validateEnvironment } from '../config/environment.js';
import { createDatabaseOptions } from '../database/database-options.js';
import {
  insertTestCaseFiles,
  TEST_CASE_FILE_ACCOUNTS,
} from './insert-test-case-files.js';
import {
  resetTestMessages,
  TEST_MESSAGING_ACCOUNTS,
} from './insert-test-messages.js';
import { insertTestAnnouncements } from './insert-test-announcements.js';
import { insertTestSatisfaction } from './insert-test-satisfaction.js';
import { insertTestSettings } from './insert-test-settings.js';
import { insertTestWorkshops } from './insert-test-workshops.js';
import {
  addDays,
  getParisToday,
  getWeekdayIndex,
} from '../date-time/paris-time.js';
import { ServiceOffering } from '../service-offerings/service-offering.entity.js';
import {
  AgentPermission,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import {
  WorkshopAttendance,
  WorkshopRegistration,
  WorkshopSession,
} from '../workshops/workshop.entity.js';

/**
 * Base des tests du site (`npm run test:e2e` dans frontend) : créée si besoin, migrée, avec quelques comptes et dossiers fictifs.
 * Le nom doit finir par « _test » : la base de travail n'est jamais touchée.
 */
const TEST_PASSWORD = 'Radimf2026!';
const INVITED_ACCOUNT_ID = '00000000-0000-4000-8000-000000000004';
/** Suit un bénéficiaire : son départ laisse quelqu'un à confier à un autre agent. */
const DEPARTING_AGENT_ID = '00000000-0000-4000-8000-000000000007';
/** Agente des tests de la partie « Bénéficiaires », avec les personnes qu'elle suit. */
const FOLLOWING_AGENT_ID = '00000000-0000-4000-8000-000000000009';
const PAST_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000010';
const CURRENT_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000012';
const PAST_WORKSHOP_ID = '00000000-0000-4000-8000-000000000100';
/** Tests de la partie « Affectations » : une agente en activité, celui qui reprend ses bénéficiaires, et un agent parti. */
const PREVIOUS_AGENT_ID = '00000000-0000-4000-8000-000000000014';
const NEW_AGENT_ID = '00000000-0000-4000-8000-000000000015';
const DEPARTED_AGENT_ID = '00000000-0000-4000-8000-000000000016';
const TRANSFERRED_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000017';
const MOVED_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000018';
/** Tests de la partie « Agendas » : une agente qui gère aussi les agendas des autres, et les personnes qu'elle suit. */
const AGENDA_AGENT_ID = '00000000-0000-4000-8000-000000000040';
const AGENDA_BENEFICIARY_IDS = [41, 42, 43].map(
  (number) => `00000000-0000-4000-8000-0000000000${number}`,
);
/** Tests de « Mes rendez-vous » : une bénéficiaire qui se connecte, avec des rendez-vous à venir, imminent et passé. */
const BOOKING_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000044';
const LEFT_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000030';
const OTHER_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000031';
const FOLLOWED_BENEFICIARY = {
  role: UserRole.Beneficiary,
  status: UserAccountStatus.Invited,
  referentAgentId: FOLLOWING_AGENT_ID,
};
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
    id: FOLLOWING_AGENT_ID,
    role: UserRole.Agent,
    firstName: 'Nadia',
    lastName: 'Brun',
    email: 'nadia.b@radimf.exemple',
    staffCode: '27319485B',
  },
  {
    ...FOLLOWED_BENEFICIARY,
    id: PAST_BENEFICIARY_ID,
    firstName: 'Ibrahim',
    lastName: 'Diop',
    email: 'ibrahim.diop@exemple.fr',
    phoneNumber: '0600000031',
  },
  {
    ...FOLLOWED_BENEFICIARY,
    id: '00000000-0000-4000-8000-000000000011',
    firstName: 'Oumar',
    lastName: 'Ba',
    phoneNumber: '0600000032',
  },
  {
    ...FOLLOWED_BENEFICIARY,
    id: CURRENT_BENEFICIARY_ID,
    firstName: 'Salimata',
    lastName: 'Cissé',
    email: 'salimata.cisse@exemple.fr',
    phoneNumber: '0600000033',
  },
  {
    ...FOLLOWED_BENEFICIARY,
    id: '00000000-0000-4000-8000-000000000013',
    firstName: 'Binta',
    lastName: 'Cissé',
    phoneNumber: '0600000034',
  },
  {
    id: PREVIOUS_AGENT_ID,
    role: UserRole.Agent,
    firstName: 'Awa',
    lastName: 'Ndiaye',
    email: 'awa.n@radimf.exemple',
    staffCode: '38165027N',
  },
  {
    id: NEW_AGENT_ID,
    role: UserRole.Agent,
    firstName: 'Paul',
    lastName: 'Girard',
    email: 'paul.g@radimf.exemple',
    staffCode: '51640928G',
  },
  {
    id: DEPARTED_AGENT_ID,
    role: UserRole.Agent,
    status: UserAccountStatus.Deactivated,
    firstName: 'Jean',
    lastName: 'Morel',
    email: 'jean.m@radimf.exemple',
    staffCode: '84072513M',
  },
  ...[
    [TRANSFERRED_BENEFICIARY_ID, 'Fanta', PREVIOUS_AGENT_ID],
    [MOVED_BENEFICIARY_ID, 'Issa', PREVIOUS_AGENT_ID],
    ['00000000-0000-4000-8000-000000000019', 'Rokia', PREVIOUS_AGENT_ID],
    [LEFT_BENEFICIARY_ID, 'Sekou', DEPARTED_AGENT_ID],
    [OTHER_BENEFICIARY_ID, 'Mory', NEW_AGENT_ID],
  ].map(([id, firstName, referentAgentId]) => ({
    ...FOLLOWED_BENEFICIARY,
    id,
    firstName,
    lastName: 'Kouyaté',
    email: `${firstName.toLowerCase()}.kouyate@exemple.fr`,
    referentAgentId,
  })),
  {
    id: AGENDA_AGENT_ID,
    role: UserRole.Agent,
    firstName: 'Inès',
    lastName: 'Martin',
    email: 'ines.m@radimf.exemple',
    staffCode: '63904718K',
    agentPermissions: [
      AgentPermission.ManageOtherAgendas,
      AgentPermission.ReassignAppointments,
    ],
  },
  ...['Hawa', 'Omar', 'Léa'].map((firstName, index) => ({
    ...FOLLOWED_BENEFICIARY,
    id: AGENDA_BENEFICIARY_IDS[index],
    firstName,
    lastName: 'Traoré',
    email: `agenda-${index}@exemple.fr`,
    phoneNumber: `060000005${index}`,
    referentAgentId: AGENDA_AGENT_ID,
  })),
  {
    id: BOOKING_BENEFICIARY_ID,
    role: UserRole.Beneficiary,
    firstName: 'Nina',
    lastName: 'Faye',
    email: 'nina@exemple.fr',
    phoneNumber: '0600000060',
    referentAgentId: AGENDA_AGENT_ID,
  },
  ...TEST_CASE_FILE_ACCOUNTS,
  ...TEST_MESSAGING_ACCOUNTS,
  // Non affectés, assez nombreux pour deux pages d'annuaire.
  ...['Adama', 'Bakary', 'Djénéba', 'Kadiatou', 'Lassana', 'Zoé'].map(
    (firstName, index) => ({
      id: `00000000-0000-4000-8000-00000000002${index}`,
      role: UserRole.Beneficiary,
      status: UserAccountStatus.Invited,
      firstName,
      lastName: 'Sanogo',
      phoneNumber: `060000004${index}`,
    }),
  ),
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

  // Avant les comptes créés pendant les tests : leurs rendez-vous empêcheraient de les supprimer.
  const appointmentRepository = dataSource.getRepository(Appointment);
  await appointmentRepository.delete({ agentId: userAccountId });
  await appointmentRepository.delete({ beneficiaryId: userAccountId });
  await dataSource.getRepository(Absence).delete({ agentId: userAccountId });
  await dataSource
    .getRepository(BlockedSlot)
    .delete({ agentId: userAccountId });
  await dataSource.getRepository(WorkWeek).delete({ agentId: userAccountId });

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
        anonymizedAt: null,
        email: null,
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

/** Un dossier clôturé et un atelier passé pour l'un, un dossier en cours pour l'autre. */
async function resetTestActivity(dataSource: DataSource): Promise<void> {
  const caseFileRepository = dataSource.getRepository(CaseFile);
  await caseFileRepository.delete({
    beneficiaryId: In(TEST_ACCOUNTS.map(({ id }) => id)),
  });
  const [{ id: caseFileTypeId, name: title }] = await dataSource
    .getRepository(CaseFileType)
    .find({ order: { createdAt: 'ASC' }, take: 1 });
  await caseFileRepository.insert(
    [
      { reference: 'RAD-2026-9001', beneficiaryId: PAST_BENEFICIARY_ID },
      { reference: 'RAD-2026-9002', beneficiaryId: CURRENT_BENEFICIARY_ID },
    ].map((caseFile) => ({
      ...caseFile,
      caseFileTypeId,
      title,
      agentId: FOLLOWING_AGENT_ID,
      closedAt:
        caseFile.beneficiaryId === PAST_BENEFICIARY_ID ? new Date() : null,
    })),
  );
  // Toutes, y compris celles programmées pendant les tests.
  await dataSource
    .getRepository(WorkshopSession)
    .createQueryBuilder()
    .delete()
    .execute();
  await dataSource.getRepository(WorkshopSession).insert({
    id: PAST_WORKSHOP_ID,
    title: 'Créer ses comptes en ligne',
    description: 'Atelier des tests.',
    day: '2026-01-15',
    startTime: '14:00',
    endTime: '16:00',
    location: 'Agence RADIMF, Poitiers',
    capacity: 8,
    facilitatorId: FOLLOWING_AGENT_ID,
  });
  await dataSource.getRepository(WorkshopRegistration).insert({
    sessionId: PAST_WORKSHOP_ID,
    beneficiaryId: PAST_BENEFICIARY_ID,
    firstName: 'Ibrahim',
    lastName: 'Diop',
    email: 'ibrahim.diop@exemple.fr',
    specialNeeds: '',
    isAddedByAgency: true,
    attendance: WorkshopAttendance.Present,
    isReminderPending: false,
    isSurveyPending: false,
  });
}

/** Rendez-vous d'une heure, deux lundis plus tard : l'un des créneaux est déjà pris chez le nouvel agent. Le dernier vient d'avoir lieu. */
async function resetTestAppointments(dataSource: DataSource): Promise<void> {
  const appointmentRepository = dataSource.getRepository(Appointment);
  const { id: serviceOfferingId } = await dataSource
    .getRepository(ServiceOffering)
    .findOneOrFail({
      where: { durationInMinutes: 60 },
      order: { createdAt: 'ASC' },
    });
  const today = getParisToday();
  const monday = addDays(today, 14 - getWeekdayIndex(today));
  await appointmentRepository.insert(
    [
      [TRANSFERRED_BENEFICIARY_ID, PREVIOUS_AGENT_ID, '09:00', '10:00'],
      [MOVED_BENEFICIARY_ID, PREVIOUS_AGENT_ID, '10:00', '11:00'],
      [OTHER_BENEFICIARY_ID, NEW_AGENT_ID, '10:00', '11:00'],
      [LEFT_BENEFICIARY_ID, DEPARTED_AGENT_ID, '16:00', '17:00'],
      [AGENDA_BENEFICIARY_IDS[0], AGENDA_AGENT_ID, '09:00', '10:00'],
      [AGENDA_BENEFICIARY_IDS[1], AGENDA_AGENT_ID, '10:00', '11:00'],
      [AGENDA_BENEFICIARY_IDS[2], AGENDA_AGENT_ID, '00:00', '01:00', today],
      [
        BOOKING_BENEFICIARY_ID,
        FOLLOWING_AGENT_ID,
        '14:00',
        '15:00',
        addDays(monday, 1),
      ],
      [
        BOOKING_BENEFICIARY_ID,
        FOLLOWING_AGENT_ID,
        '00:00',
        '01:00',
        addDays(today, 1),
      ],
      [
        BOOKING_BENEFICIARY_ID,
        FOLLOWING_AGENT_ID,
        '10:00',
        '11:00',
        addDays(today, -2),
      ],
    ].map(
      ([beneficiaryId, agentId, startTime, endTime, day = monday], index) => ({
        id: `00000000-0000-4000-8000-00000000005${index}`,
        beneficiaryId,
        agentId,
        startTime,
        endTime,
        day,
        serviceOfferingId,
      }),
    ),
  );
}

await createDatabase();
const dataSource = await new DataSource(
  createDatabaseOptions(environment),
).initialize();
try {
  await dataSource.runMigrations();
  await resetTestAccounts(dataSource);
  await resetTestActivity(dataSource);
  await insertTestWorkshops(dataSource);
  await insertTestSatisfaction(dataSource);
  await insertTestAnnouncements(dataSource);
  await insertTestCaseFiles(dataSource, environment.DOCUMENTS_DIRECTORY);
  await resetTestMessages(
    dataSource,
    TEST_ACCOUNTS.flatMap(({ id }) => id ?? []),
    environment.DOCUMENTS_DIRECTORY,
  );
  await resetTestAppointments(dataSource);
  await insertTestSettings(dataSource);
} finally {
  await dataSource.destroy();
}
