import { randomInt, randomUUID } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { ActivityLogEntry } from '../src/activity-log/activity-log-entry.entity.js';
import { STAFF_IDLE_LIMIT_IN_MILLISECONDS } from '../src/authentication/session-authentication.provider.js';
import { SessionEntity } from '../src/authentication/session.entity.js';
import {
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../src/user-accounts/user-account.entity.js';
import { UserAccountsService } from '../src/user-accounts/user-accounts.service.js';
import {
  createTestApplication,
  deleteTestAccounts,
} from './create-test-application.js';

const PASSWORD = 'Correct-Password-1!';
const CHROME_ON_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36';

type StaffMember = { account: UserAccount; cookie: string };
type Method = 'get' | 'post' | 'put' | 'delete';

describe('Staff accounts, sessions and activity log', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let passwordHash: string;
  let administrator: StaffMember;
  let agent: StaffMember;
  // Nom propre à cette exécution : retrouve et efface seulement les données de ce test.
  const testName = `Test${Array.from({ length: 8 }, () => String.fromCharCode(97 + randomInt(26))).join('')}`;
  const createEmail = () =>
    `${testName.toLowerCase()}-${randomInt(1_000_000_000)}@example.org`;

  const send = (method: Method, path: string, cookie = '', body?: object) =>
    request(app.getHttpServer())
      [method](path)
      .set('Cookie', cookie)
      .set('User-Agent', CHROME_ON_WINDOWS)
      .send(body);
  const signIn = (account: UserAccount, password = PASSWORD) =>
    request(app.getHttpServer())
      .post('/authentication/sign-in')
      .set('X-Forwarded-For', `10.1.${randomInt(256)}.${randomInt(1, 255)}`)
      .set('User-Agent', CHROME_ON_WINDOWS)
      .send({ audience: 'staff', identifier: account.staffCode, password });
  const openSession = async (account: UserAccount) =>
    (await signIn(account).expect(200)).get('Set-Cookie')![0].split(';')[0];
  const findAccount = (id: string) =>
    dataSource.getRepository(UserAccount).findOneByOrFail({ id });

  async function createStaffMember(
    role: UserRole.Agent | UserRole.Administrator,
    firstName = 'Aïcha',
  ): Promise<StaffMember> {
    const account = await app
      .get(UserAccountsService, { strict: false })
      .createStaffAccount({
        role,
        status: UserAccountStatus.Active,
        firstName,
        lastName: testName,
        email: createEmail(),
        passwordHash,
      });
    await dataSource
      .getRepository(UserAccount)
      .update({ id: account.id }, { twoFactorEnabled: false });
    return { account, cookie: await openSession(account) };
  }

  /** Actions du journal concernant ce test, de la plus récente à la plus ancienne. */
  async function readActions(
    filters = '',
    cookie = administrator.cookie,
  ): Promise<string[]> {
    const { body } = await send(
      'get',
      `/activity-log?audience=staff&search=${testName}&pageSize=100${filters}`,
      cookie,
    ).expect(200);
    return body.entries.map(({ action }: ActivityLogEntry) => action);
  }

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    passwordHash = await app
      .get(PasswordHasher, { strict: false })
      .hash(PASSWORD);
    administrator = await createStaffMember(UserRole.Administrator, 'Mariam');
    agent = await createStaffMember(UserRole.Agent);
  });
  beforeEach(() => mailbox.clear());
  afterAll(async () => {
    await deleteTestAccounts(
      dataSource,
      await dataSource
        .getRepository(UserAccount)
        .findBy({ lastName: testName }),
    );
    await app.close();
  });

  it.each([
    ['get', '/staff-accounts'],
    ['put', `/staff-accounts/${randomUUID()}`],
    ['post', `/staff-accounts/${randomUUID()}/reveal`],
    ['post', `/staff-accounts/${randomUUID()}/suspend`],
    ['post', `/staff-accounts/${randomUUID()}/deactivate`],
    ['post', `/staff-accounts/${randomUUID()}/reactivate`],
    ['post', `/staff-accounts/${randomUUID()}/resend-staff-code`],
    ['get', '/sessions/staff'],
    ['delete', '/sessions/staff/unknown'],
    ['get', '/activity-log?audience=staff'],
    ['get', '/activity-log/authors?audience=staff'],
    ['get', '/activity-log/export?audience=staff'],
  ] as [Method, string][])(
    'keeps %s %s for administrators',
    async (method, path) => {
      await send(
        method,
        path,
        agent.cookie,
        method === 'get' ? undefined : {},
      ).expect(403);
      await send(method, path, '', method === 'get' ? undefined : {}).expect(
        401,
      );
    },
  );

  it('lists the staff with masked details, and reveals one on demand', async () => {
    const { body } = await send(
      'get',
      `/staff-accounts?search=aicha%20${testName.toUpperCase()}`,
      administrator.cookie,
    ).expect(200);
    const listedAgent = body.find(
      ({ id }: UserAccount) => id === agent.account.id,
    );
    expect(listedAgent).toMatchObject({
      status: 'active',
      maskedStaffCode: '••••••••T',
    });
    expect(listedAgent.lastSignedInAt).not.toBeNull();
    expect(JSON.stringify(body)).not.toContain(agent.account.email);
    expect(JSON.stringify(body)).not.toContain(agent.account.staffCode);
    await send(
      'post',
      `/staff-accounts/${agent.account.id}/reveal`,
      administrator.cookie,
      { field: 'staffCode' },
    ).expect(200, { value: agent.account.staffCode });
    await send(
      'post',
      `/staff-accounts/${agent.account.id}/reveal`,
      administrator.cookie,
      { field: 'passwordHash' },
    ).expect(400);
    expect((await readActions())[0]).toBe('Identifiant de connexion consulté');
  });

  it('updates an account: permissions only for an agent, phone number erased', async () => {
    const { account } = await createStaffMember(UserRole.Agent);
    const changes = {
      firstName: 'Fatou',
      lastName: testName,
      email: account.email,
      phoneNumber: '06 12 34 56 78',
      agentPermissions: ['close_case_files'],
    };
    await send(
      'put',
      `/staff-accounts/${account.id}`,
      administrator.cookie,
      changes,
    ).expect(200, { isInvitationSent: null });
    expect(await findAccount(account.id)).toMatchObject({
      firstName: 'Fatou',
      phoneNumber: '0612345678',
      agentPermissions: ['close_case_files'],
    });
    expect((await readActions())[0]).toBe('Compte modifié : permissions');
    await send('put', `/staff-accounts/${account.id}`, administrator.cookie, {
      ...changes,
      phoneNumber: '',
    }).expect(200);
    expect((await findAccount(account.id)).phoneNumber).toBeNull();
    await send('put', `/staff-accounts/${account.id}`, administrator.cookie, {
      ...changes,
      agentPermissions: ['everything'],
    }).expect(400);
    const ownChanges = {
      ...changes,
      email: administrator.account.email,
      firstName: 'Mariam',
    };
    await send(
      'put',
      `/staff-accounts/${administrator.account.id}`,
      administrator.cookie,
      ownChanges,
    ).expect(200);
    expect(
      (await findAccount(administrator.account.id)).agentPermissions,
    ).toEqual([]);
  });

  it('invites again, at the new address only, when the email of an invited person changes', async () => {
    const [firstEmail, secondEmail] = [createEmail(), createEmail()];
    const invitation = {
      role: 'agent',
      firstName: 'Nadia',
      lastName: testName,
      email: firstEmail,
      agentPermissions: ['reassign_appointments'],
    };
    const { body } = await send(
      'post',
      '/invitations/staff',
      administrator.cookie,
      invitation,
    ).expect(201);
    expect((await findAccount(body.accountId)).agentPermissions).toEqual([
      'reassign_appointments',
    ]);
    expect((await readActions())[0]).toBe(
      'Compte agent créé (invitation envoyée)',
    );
    const readToken = (email: string) =>
      new URL(
        mailbox.assertSent({ to: email }).text!.match(/http\S+/)![0],
      ).searchParams.get('jeton');
    const checkLink = (token: string | null) =>
      send('post', '/authentication/check-link', '', {
        token,
        purpose: 'invitation',
      });
    await send(
      'put',
      `/staff-accounts/${body.accountId}`,
      administrator.cookie,
      { ...invitation, email: secondEmail },
    ).expect(200, { isInvitationSent: true });
    await checkLink(readToken(firstEmail)).expect(200, { status: 'unknown' });
    expect(
      (await checkLink(readToken(secondEmail)).expect(200)).body.status,
    ).toBe('valid');
    // Bloqué avant d'avoir choisi un mot de passe, puis réactivé : la personne redevient invitée.
    await send(
      'post',
      `/staff-accounts/${body.accountId}/deactivate`,
      administrator.cookie,
      { reason: 'Démission' },
    ).expect(204);
    await checkLink(readToken(secondEmail)).expect(200, { status: 'unknown' });
    await send(
      'post',
      `/staff-accounts/${body.accountId}/reactivate`,
      administrator.cookie,
    ).expect(204);
    expect((await findAccount(body.accountId)).status).toBe('invited');
  });

  it('suspends an agent at once, with a substitute, then gives the access back', async () => {
    const { account, cookie } = await createStaffMember(
      UserRole.Agent,
      'Karim',
    );
    const suspend = (substituteAccountId: string) =>
      send(
        'post',
        `/staff-accounts/${account.id}/suspend`,
        administrator.cookie,
        { substituteAccountId, reason: 'Congé' },
      );
    await suspend(account.id).expect(409);
    await suspend(administrator.account.id).expect(409);
    await suspend('unknown').expect(400);
    await send('get', '/authentication/me', cookie).expect(200);

    await suspend(agent.account.id).expect(200, {
      transferredAppointmentCount: 0,
      remainingAppointmentCount: 0,
    });
    await send('get', '/authentication/me', cookie).expect(401);
    await signIn(account).expect(401);
    expect(
      await dataSource
        .getRepository(SessionEntity)
        .countBy({ userId: account.id }),
    ).toBe(0);
    expect(await readActions()).toContain(
      `Compte suspendu (Congé), suppléance : Aïcha ${testName}`,
    );

    await send(
      'post',
      `/staff-accounts/${account.id}/reactivate`,
      administrator.cookie,
    ).expect(204);
    await send(
      'post',
      `/staff-accounts/${account.id}/reactivate`,
      administrator.cookie,
    ).expect(409);
    expect(await findAccount(account.id)).toMatchObject({
      status: 'active',
      substituteAccountId: null,
      suspendedAt: null,
    });
    await signIn(account).expect(200);
  });

  it('refuses to block your own account or suspend an administrator', async () => {
    const other = await createStaffMember(UserRole.Administrator);
    const body = { substituteAccountId: agent.account.id, reason: 'Congé' };
    await send(
      'post',
      `/staff-accounts/${administrator.account.id}/deactivate`,
      administrator.cookie,
      body,
    ).expect(409);
    await send(
      'post',
      `/staff-accounts/${other.account.id}/suspend`,
      administrator.cookie,
      body,
    ).expect(409);
    await send(
      'post',
      `/staff-accounts/${other.account.id}/deactivate`,
      administrator.cookie,
      body,
    ).expect(204);
    await send('get', '/authentication/me', other.cookie).expect(401);
  });

  it('never touches a beneficiary account', async () => {
    const repository = dataSource.getRepository(UserAccount);
    const beneficiary = await repository.save(
      repository.create({
        role: UserRole.Beneficiary,
        firstName: 'Samba',
        lastName: testName,
        email: createEmail(),
      }),
    );
    await send(
      'post',
      `/staff-accounts/${beneficiary.id}/reveal`,
      administrator.cookie,
      { field: 'email' },
    ).expect(404);
    await send(
      'post',
      `/staff-accounts/${beneficiary.id}/deactivate`,
      administrator.cookie,
      { reason: 'Test' },
    ).expect(404);
  });

  it('sends the staff code again by email only', async () => {
    const response = await send(
      'post',
      `/staff-accounts/${agent.account.id}/resend-staff-code`,
      administrator.cookie,
    ).expect(204);
    expect(response.text).toBe('');
    expect(mailbox.assertSent({ to: agent.account.email! }).text).toContain(
      agent.account.staffCode,
    );
  });

  it('lets each person choose the emailed code for their own account', async () => {
    const { account, cookie } = await createStaffMember(UserRole.Agent);
    await send('put', '/authentication/two-factor', cookie, {
      isEnabled: 'yes',
    }).expect(400);
    await send('put', '/authentication/two-factor', cookie, {
      isEnabled: true,
    }).expect(204);
    expect(
      (await send('get', '/authentication/me', cookie).expect(200)).body,
    ).toMatchObject({ twoFactorEnabled: true, agentPermissions: [] });
    expect((await signIn(account).expect(200)).body.status).toBe(
      'code-required',
    );
  });

  it('shows and closes your own devices, never those of someone else', async () => {
    const { account, cookie } = await createStaffMember(UserRole.Agent);
    const [secondCookie, thirdCookie] = [
      await openSession(account),
      await openSession(account),
    ];
    const listSessions = async (sessionCookie: string) =>
      (await send('get', '/sessions', sessionCookie).expect(200)).body as {
        id: string;
        isCurrent: boolean;
      }[];
    const sessions = await listSessions(cookie);
    expect(sessions).toHaveLength(3);
    expect(sessions.filter(({ isCurrent }) => isCurrent)).toHaveLength(1);
    expect(sessions[0]).toMatchObject({
      deviceType: 'computer',
      browser: 'Chrome',
      operatingSystem: 'Windows',
    });

    const secondSessionId = (await listSessions(secondCookie)).find(
      ({ isCurrent }) => isCurrent,
    )!.id;
    await send('delete', `/sessions/${secondSessionId}`, agent.cookie).expect(
      404,
    );
    await send('delete', `/sessions/${secondSessionId}`, cookie).expect(204);
    await send('get', '/authentication/me', secondCookie).expect(401);
    await send('delete', '/sessions/others', cookie).expect(204);
    await send('get', '/authentication/me', thirdCookie).expect(401);
    await send('get', '/authentication/me', cookie).expect(200);
  });

  it('lets an administrator see and close a staff session, but not an idle one', async () => {
    const { account, cookie } = await createStaffMember(UserRole.Agent);
    const idle = await createStaffMember(UserRole.Agent);
    const lastActiveAt = new Date(
      Date.now() - STAFF_IDLE_LIMIT_IN_MILLISECONDS - 1000,
    );
    await dataSource
      .getRepository(SessionEntity)
      .update({ userId: idle.account.id }, { lastActiveAt });
    const { body } = await send(
      'get',
      '/sessions/staff',
      administrator.cookie,
    ).expect(200);
    const findSession = (accountId: string) =>
      body.find(
        (session: { accountId: string }) => session.accountId === accountId,
      );
    expect(findSession(idle.account.id)).toBeUndefined();
    expect(findSession(account.id).accountName).toBe(`Aïcha ${testName}`);
    await send(
      'delete',
      `/sessions/staff/${findSession(account.id).id}`,
      administrator.cookie,
    ).expect(204);
    await send('get', '/authentication/me', cookie).expect(401);
  });

  it('records sign-ins and failures, and searches without accents', async () => {
    const { account } = await createStaffMember(UserRole.Agent, 'Élodie');
    await signIn(account, 'wrong').expect(401);
    await vi.waitFor(async () =>
      expect((await readActions('&author=system'))[0]).toBe(
        'Échec de connexion',
      ),
    );
    expect(await readActions(`&author=${account.id}&type=sign_in`)).toEqual([
      'Connexion réussie',
    ]);
    const search = async (text: string) =>
      (
        await send(
          'get',
          `/activity-log?audience=staff&search=${encodeURIComponent(text)}`,
          administrator.cookie,
        ).expect(200)
      ).body.totalCount;
    expect(await search(`elodie ${testName}`)).toBe(2);
    expect(await search(`${testName}%`)).toBe(0);
  });

  it('pages, sorts and filters the log', async () => {
    const newestFirst = await dataSource.getRepository(ActivityLogEntry).find({
      where: { authorAccountId: administrator.account.id },
      order: { id: 'DESC' },
    });
    const readIds = async (query: string) => {
      const { body } = await send(
        'get',
        `/activity-log?audience=staff&author=${administrator.account.id}&${query}`,
        administrator.cookie,
      ).expect(200);
      return body.entries.map(({ id }: ActivityLogEntry) => id);
    };
    const ids = newestFirst.map(({ id }) => id);
    expect(await readIds('page=2&pageSize=2')).toEqual(ids.slice(2, 4));
    expect(await readIds('order=oldest&pageSize=1')).toEqual(ids.slice(-1));
    expect(
      await readIds(`since=${new Date(Date.now() + 60_000).toISOString()}`),
    ).toEqual([]);
    for (const wrongQuery of [
      'page=0',
      'pageSize=1000',
      'type=other',
      'since=yesterday',
      'order=random',
      'author=me',
    ]) {
      await send(
        'get',
        `/activity-log?audience=staff&${wrongQuery}`,
        administrator.cookie,
      ).expect(400);
    }
    await send('get', '/activity-log', administrator.cookie).expect(400);
  });

  it('keeps the beneficiary log apart, lists the authors and exports the entries', async () => {
    const beneficiariesLog = await send(
      'get',
      `/activity-log?audience=beneficiaries&search=${testName}`,
      administrator.cookie,
    ).expect(200);
    expect(beneficiariesLog.body).toEqual({ entries: [], totalCount: 0 });
    const authors = await send(
      'get',
      '/activity-log/authors?audience=staff',
      administrator.cookie,
    ).expect(200);
    expect(authors.body).toContainEqual({
      id: administrator.account.id,
      name: `Mariam ${testName}`,
    });
    const csv = await send(
      'get',
      `/activity-log/export?audience=staff&author=${administrator.account.id}`,
      administrator.cookie,
    ).expect(200);
    expect(csv.get('Content-Type')).toContain('text/csv');
    expect(csv.text).toContain(
      `"Mariam ${testName}";"Connexions";"Connexion réussie"`,
    );
  });
});
