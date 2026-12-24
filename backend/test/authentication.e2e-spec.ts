import { randomInt } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource, In } from 'typeorm';
import { SessionEntity } from '../src/authentication/session.entity.js';
import { STAFF_IDLE_LIMIT_IN_MILLISECONDS } from '../src/authentication/session-authentication.provider.js';
import { SignInChallenge } from '../src/authentication/sign-in-challenge.entity.js';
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

describe('Authentication', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let passwordHash: string;
  const createdAccountIds: string[] = [];

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    passwordHash = await app
      .get(PasswordHasher, { strict: false })
      .hash(PASSWORD);
  });
  beforeEach(() => mailbox.clear());
  afterAll(async () => {
    await deleteTestAccounts(
      dataSource,
      await dataSource
        .getRepository(UserAccount)
        .findBy({ id: In(createdAccountIds) }),
    );
    await app.close();
  });

  const uniqueDigits = () => String(randomInt(100_000_000)).padStart(8, '0');

  async function createBeneficiary(changes: Partial<UserAccount> = {}) {
    const digits = uniqueDigits();
    const repository = dataSource.getRepository(UserAccount);
    const account = await repository.save(
      repository.create({
        role: UserRole.Beneficiary,
        status: UserAccountStatus.Active,
        firstName: 'Aminata',
        lastName: 'K.',
        email: `test-${digits}@example.org`,
        phoneNumber: `06${digits}`,
        passwordHash,
        ...changes,
      }),
    );
    createdAccountIds.push(account.id);
    return account;
  }

  async function createAgent() {
    const account = await app
      .get(UserAccountsService, { strict: false })
      .createStaffAccount({
        role: UserRole.Agent,
        status: UserAccountStatus.Active,
        firstName: 'Aïcha',
        lastName: 'Élan',
        email: `agent-${uniqueDigits()}@example.org`,
        passwordHash,
      });
    createdAccountIds.push(account.id);
    return account;
  }

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(`/authentication/${path}`).send(body);
  const signIn = (
    audience: string,
    identifier: string | null,
    password = PASSWORD,
  ) => post('sign-in', { audience, identifier, password });
  const getCurrentAccount = (cookie: string) =>
    request(app.getHttpServer())
      .get('/authentication/me')
      .set('Cookie', cookie);
  const readCookie = (response: request.Response) =>
    response.get('Set-Cookie')![0].split(';')[0];

  async function requestCode() {
    const agent = await createAgent();
    const { body } = await signIn('staff', agent.staffCode).expect(200);
    const code = mailbox
      .assertSent({ to: agent.email! })
      .text!.match(/\b\d{6}\b/)![0];
    return { agent, code, challengeToken: body.challengeToken as string, body };
  }

  async function signInAgent() {
    const { agent, code, challengeToken } = await requestCode();
    return {
      agent,
      cookie: readCookie(
        await post('verify-code', { challengeToken, code }).expect(200),
      ),
    };
  }

  it('requires a session by default', () => getCurrentAccount('').expect(401));

  it('signs a beneficiary in by email or phone number, without a code', async () => {
    const account = await createBeneficiary();
    await signIn('beneficiary', account.email!.toUpperCase()).expect(200);
    const response = await signIn(
      'beneficiary',
      `+33 ${account.phoneNumber!.slice(1)}`,
    ).expect(200);
    const expectedAccount = {
      id: account.id,
      role: 'beneficiary',
      firstName: 'Aminata',
      lastName: 'K.',
    };
    expect(response.body).toEqual({
      status: 'signed-in',
      account: expectedAccount,
    });
    expect(response.get('Set-Cookie')![0]).toMatch(/HttpOnly/i);
    await getCurrentAccount(readCookie(response)).expect(200, {
      ...expectedAccount,
      agentPermissions: [],
      twoFactorEnabled: false,
    });
    mailbox.assertNotSent();
  });

  it('signs a staff member in only after the emailed code, which works once', async () => {
    const { agent, code, challengeToken, body } = await requestCode();
    expect(agent.staffCode).toMatch(/^\d{8}E$/);
    expect(body).toEqual({
      status: 'code-required',
      challengeToken,
      maskedEmail: 'a••••@example.org',
    });
    const response = await post('verify-code', { challengeToken, code }).expect(
      200,
    );
    await getCurrentAccount(readCookie(response)).expect(200);
    await post('verify-code', { challengeToken, code }).expect(401);
  });

  it('refuses the right code after 5 wrong ones, even sent at the same time', async () => {
    const { code, challengeToken } = await requestCode();
    const wrongCode = code === '000000' ? '111111' : '000000';
    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        post('verify-code', { challengeToken, code: wrongCode }),
      ),
    );
    expect(responses.map(({ status }) => status)).toEqual([
      401, 401, 401, 401, 401,
    ]);
    await post('verify-code', { challengeToken, code }).expect(401);
  });

  it('sends a new code without asking for the password again', async () => {
    const { agent, code, challengeToken } = await requestCode();
    mailbox.clear();
    const { body } = await post('resend-code', { challengeToken }).expect(200);
    expect(body).toMatchObject({ status: 'code-required' });
    const newCode = mailbox
      .assertSent({ to: agent.email! })
      .text!.match(/\b\d{6}\b/)![0];

    await post('verify-code', { challengeToken, code }).expect(401);
    await post('resend-code', { challengeToken }).expect(401);
    await post('verify-code', {
      challengeToken: body.challengeToken,
      code: newCode,
    }).expect(200);
  });

  it('refuses an expired code', async () => {
    const { agent, code, challengeToken } = await requestCode();
    await dataSource
      .getRepository(SignInChallenge)
      .update(
        { userAccountId: agent.id },
        { expiresAt: new Date(Date.now() - 1000) },
      );
    await post('verify-code', { challengeToken, code }).expect(401);
  });

  it('answers the same error for a wrong password, an unknown account and a suspended one', async () => {
    const active = await createBeneficiary();
    const suspended = await createBeneficiary({
      status: UserAccountStatus.Suspended,
      suspendedAt: new Date(),
    });
    const responses = await Promise.all([
      signIn('beneficiary', active.email, 'wrong'),
      signIn('beneficiary', `unknown-${uniqueDigits()}@example.org`),
      signIn('beneficiary', suspended.email),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([401, 401, 401]);
    expect(new Set(responses.map(({ text }) => text)).size).toBe(1);
  });

  it('keeps the two entrances separate', async () => {
    const agent = await createAgent();
    await signIn('beneficiary', agent.email).expect(401);
    await signIn('beneficiary', agent.staffCode).expect(400);
  });

  it('limits sign-in attempts per account', async () => {
    const { email } = await createBeneficiary();
    for (let attempt = 0; attempt < 5; attempt++)
      await signIn('beneficiary', email, 'wrong').expect(401);
    await signIn('beneficiary', email).expect(429);
  });

  it('ends the access of a suspended account at once', async () => {
    const { agent, cookie } = await signInAgent();
    await dataSource
      .getRepository(UserAccount)
      .update(
        { id: agent.id },
        { status: UserAccountStatus.Suspended, suspendedAt: new Date() },
      );
    await getCurrentAccount(cookie).expect(401);
  });

  it('ends an idle staff session for good', async () => {
    const { agent, cookie } = await signInAgent();
    const lastActiveAt = new Date(
      Date.now() - STAFF_IDLE_LIMIT_IN_MILLISECONDS - 1000,
    );
    await dataSource
      .getRepository(SessionEntity)
      .update({ userId: agent.id }, { lastActiveAt });
    await getCurrentAccount(cookie).expect(401);
    await getCurrentAccount(cookie).expect(401);
  });

  it('signs out', async () => {
    const { cookie } = await signInAgent();
    await request(app.getHttpServer())
      .post('/authentication/sign-out')
      .set('Cookie', cookie)
      .expect(204);
    await getCurrentAccount(cookie).expect(401);
    await post('sign-out', {}).expect(204);
  });

  it.each([
    [
      'an unknown audience',
      { audience: 'other', identifier: 'a@example.org', password: 'x' },
    ],
    [
      'a missing password',
      { audience: 'beneficiary', identifier: 'a@example.org' },
    ],
    [
      'a malformed identifier',
      { audience: 'staff', identifier: '1234', password: 'x' },
    ],
  ])('refuses %s', async (_description, body) => {
    await post('sign-in', body).expect(400);
  });
});
