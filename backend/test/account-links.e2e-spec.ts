import { randomInt, randomUUID } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource, In } from 'typeorm';
import { AccountLink } from '../src/authentication/account-link.entity.js';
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
const NEW_PASSWORD = 'Another-Password-2!';

describe('Invitations and forgotten password', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let passwordHash: string;
  let administratorCookie: string;
  let agentCookie: string;
  const testEmails: string[] = [];
  let visitorAddress: string;

  const uniqueDigits = () => String(randomInt(100_000_000)).padStart(8, '0');
  function createEmail() {
    const email = `link-${uniqueDigits()}@example.org`;
    testEmails.push(email);
    return email;
  }

  const post = (path: string, body: object, cookie = '') =>
    request(app.getHttpServer())
      .post(path)
      .set('X-Forwarded-For', visitorAddress)
      .set('Cookie', cookie)
      .send(body);
  const readCookie = (response: request.Response) =>
    response.get('Set-Cookie')![0].split(';')[0];
  const signIn = (
    audience: string,
    identifier: string | null,
    password: string,
  ) => post('/authentication/sign-in', { audience, identifier, password });
  const setPassword = (
    token: string,
    purpose: string,
    password = NEW_PASSWORD,
  ) => post('/authentication/set-password', { token, purpose, password });
  const checkLink = (token: string, purpose: string) =>
    post('/authentication/check-link', { token, purpose });
  const forgotPassword = (audience: string, identifier: string | null) =>
    post('/authentication/forgot-password', { audience, identifier });

  /** Jeton du dernier e-mail reçu ; la demande de réinitialisation est traitée après la réponse. */
  const readToken = (email: string) =>
    vi.waitFor(() =>
      new URL(
        mailbox.assertSent({ to: email }).text!.match(/http\S+/)![0],
      ).searchParams.get('jeton')!,
    );

  async function createStaffMember(
    role: UserRole.Agent | UserRole.Administrator,
  ) {
    const account = await app
      .get(UserAccountsService, { strict: false })
      .createStaffAccount({
        role,
        status: UserAccountStatus.Active,
        firstName: 'Nadia',
        lastName: 'Bakri',
        email: createEmail(),
        passwordHash,
      });
    await dataSource
      .getRepository(UserAccount)
      .update({ id: account.id }, { twoFactorEnabled: false });
    return {
      account,
      cookie: readCookie(
        await signIn('staff', account.staffCode, PASSWORD).expect(200),
      ),
    };
  }

  async function inviteBeneficiary() {
    const email = createEmail();
    const { body } = await post(
      '/beneficiaries',
      {
        firstName: 'Aminata',
        lastName: "N'Diaye",
        email,
        phoneNumber: '0612345678',
        sendInvitation: true,
      },
      agentCookie,
    ).expect(201);
    expect(body.isInvitationSent).toBe(true);
    return {
      email,
      accountId: body.beneficiaryId as string,
      token: await readToken(email),
    };
  }

  async function createActiveBeneficiary() {
    const { email, accountId, token } = await inviteBeneficiary();
    const cookie = readCookie(
      await setPassword(token, 'invitation', PASSWORD).expect(204),
    );
    mailbox.clear();
    return { email, accountId, cookie };
  }

  // Une adresse IP par test : les limites d'un test ne gênent pas les autres.
  const changeVisitorAddress = () =>
    (visitorAddress = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`);

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    passwordHash = await app
      .get(PasswordHasher, { strict: false })
      .hash(PASSWORD);
    changeVisitorAddress();
    administratorCookie = (await createStaffMember(UserRole.Administrator))
      .cookie;
    agentCookie = (await createStaffMember(UserRole.Agent)).cookie;
  });
  beforeEach(() => {
    mailbox.clear();
    changeVisitorAddress();
  });
  afterAll(async () => {
    await deleteTestAccounts(
      dataSource,
      await dataSource
        .getRepository(UserAccount)
        .findBy({ email: In(testEmails) }),
    );
    await app.close();
  });

  it('activates a beneficiary account from the invitation and signs the person in', async () => {
    const { email, accountId, token } = await inviteBeneficiary();
    await signIn('beneficiary', email, NEW_PASSWORD).expect(401);
    const { body } = await checkLink(token, 'invitation').expect(200);
    expect(body).toEqual({
      status: 'valid',
      account: {
        id: accountId,
        role: 'beneficiary',
        firstName: 'Aminata',
        lastName: "N'Diaye",
      },
    });
    const cookie = readCookie(
      await setPassword(token, 'invitation').expect(204),
    );
    await request(app.getHttpServer())
      .get('/authentication/me')
      .set('Cookie', cookie)
      .expect(200);
    await signIn('beneficiary', email, NEW_PASSWORD).expect(200);
    await setPassword(token, 'invitation', PASSWORD).expect(400);
  });

  it('uses a link once, even when it is sent twice at the same time', async () => {
    const { token } = await inviteBeneficiary();
    const responses = await Promise.all([
      setPassword(token, 'invitation'),
      setPassword(token, 'invitation'),
    ]);
    expect(responses.map(({ status }) => status)).toEqual(
      expect.arrayContaining([204, 400]),
    );
  });

  it('sends the staff code only by email', async () => {
    const email = createEmail();
    const { body } = await post(
      '/invitations/staff',
      {
        role: 'agent',
        agentPermissions: [],
        firstName: 'Élodie',
        lastName: 'Zola',
        email,
      },
      administratorCookie,
    ).expect(201);
    expect(Object.keys(body).sort()).toEqual(['accountId', 'isInvitationSent']);
    expect(mailbox.assertSent({ to: email }).text).toMatch(/\b\d{8}Z\b/);
  });

  it('lets only an administrator invite staff, and only staff invite', async () => {
    const invitation = {
      role: 'administrator',
      firstName: 'Paul',
      lastName: 'Roy',
      email: 'paul@example.org',
    };
    const { cookie } = await createActiveBeneficiary();
    await post('/invitations/staff', invitation, agentCookie).expect(403);
    await post('/beneficiaries', invitation, cookie).expect(403);
    await post('/beneficiaries', invitation).expect(401);
    mailbox.assertNotSent();
  });

  it('refuses an email already used and invalid details', async () => {
    const { email } = await inviteBeneficiary();
    const person = {
      firstName: 'Aminata',
      lastName: 'K',
      email,
      phoneNumber: '0612345678',
      sendInvitation: true,
    };
    await post('/beneficiaries', person, agentCookie).expect(409);
    await post(
      '/beneficiaries',
      { ...person, email: 'wrong' },
      agentCookie,
    ).expect(400);
    await post(
      '/beneficiaries',
      { ...person, firstName: 'http://evil.example' },
      agentCookie,
    ).expect(400);
    await post(
      '/beneficiaries',
      { ...person, phoneNumber: '12' },
      agentCookie,
    ).expect(400);
  });

  it('replaces the previous invitation when it is sent again', async () => {
    const { email, accountId, token } = await inviteBeneficiary();
    mailbox.clear();
    await post(`/beneficiaries/${accountId}/invite`, {}, agentCookie).expect(
      204,
    );
    await checkLink(token, 'invitation').expect(200, { status: 'unknown' });
    await setPassword(await readToken(email), 'invitation').expect(204);
    await post(`/beneficiaries/${accountId}/invite`, {}, agentCookie).expect(
      409,
    );
    await post(`/beneficiaries/${randomUUID()}/invite`, {}, agentCookie).expect(
      404,
    );
  });

  it('does not let an agent resend a staff invitation', async () => {
    const email = createEmail();
    const { body } = await post(
      '/invitations/staff',
      {
        role: 'agent',
        agentPermissions: [],
        firstName: 'Léa',
        lastName: 'Roy',
        email,
      },
      administratorCookie,
    ).expect(201);
    await post(
      `/invitations/staff/${body.accountId}/resend`,
      {},
      agentCookie,
    ).expect(403);
    await post(
      `/invitations/staff/${body.accountId}/resend`,
      {},
      administratorCookie,
    ).expect(204);
  });

  it('changes a forgotten password and closes the open sessions', async () => {
    const { email, cookie } = await createActiveBeneficiary();
    await forgotPassword('beneficiary', email).expect(204);
    const token = await readToken(email);
    await setPassword(token, 'invitation').expect(400);
    const response = await setPassword(token, 'password_reset').expect(204);
    expect(response.get('Set-Cookie')).toBeUndefined();
    await request(app.getHttpServer())
      .get('/authentication/me')
      .set('Cookie', cookie)
      .expect(401);
    await signIn('beneficiary', email, PASSWORD).expect(401);
    await signIn('beneficiary', email, NEW_PASSWORD).expect(200);
  });

  it('cancels a sign-in code requested with the old password', async () => {
    const { account } = await createStaffMember(UserRole.Agent);
    await dataSource
      .getRepository(UserAccount)
      .update({ id: account.id }, { twoFactorEnabled: true });
    const { body } = await signIn('staff', account.staffCode, PASSWORD).expect(
      200,
    );
    const code = mailbox
      .assertSent({ to: account.email! })
      .text!.match(/\b\d{6}\b/)![0];
    mailbox.clear();
    await forgotPassword('staff', account.staffCode).expect(204);
    await setPassword(await readToken(account.email!), 'password_reset').expect(
      204,
    );
    await post('/authentication/verify-code', {
      challengeToken: body.challengeToken,
      code,
    }).expect(401);
  });

  it('answers the same for unknown, invited and suspended accounts, without sending anything', async () => {
    const invited = await inviteBeneficiary();
    const suspended = await createActiveBeneficiary();
    await dataSource
      .getRepository(UserAccount)
      .update(
        { id: suspended.accountId },
        { status: UserAccountStatus.Suspended, suspendedAt: new Date() },
      );
    mailbox.clear();
    await forgotPassword(
      'beneficiary',
      `unknown-${uniqueDigits()}@example.org`,
    ).expect(204);
    await forgotPassword('beneficiary', invited.email).expect(204);
    await forgotPassword('beneficiary', suspended.email).expect(204);
    await new Promise((resolve) => setTimeout(resolve, 200));
    mailbox.assertNotSent();
  });

  it('refuses an expired link, and a link whose account was suspended', async () => {
    const { email, accountId } = await createActiveBeneficiary();
    await forgotPassword('beneficiary', email).expect(204);
    const token = await readToken(email);
    await dataSource
      .getRepository(UserAccount)
      .update(
        { id: accountId },
        { status: UserAccountStatus.Suspended, suspendedAt: new Date() },
      );
    await setPassword(token, 'password_reset').expect(400);
    await dataSource
      .getRepository(UserAccount)
      .update(
        { id: accountId },
        { status: UserAccountStatus.Active, suspendedAt: null },
      );
    await dataSource
      .getRepository(AccountLink)
      .update(
        { userAccountId: accountId },
        { expiresAt: new Date(Date.now() - 1000) },
      );
    await checkLink(token, 'password_reset').expect(200, { status: 'expired' });
    await setPassword(token, 'password_reset').expect(400);
  });

  it('refuses a weak password and keeps the link usable', async () => {
    const { token } = await inviteBeneficiary();
    for (const weakPassword of [
      'Ab1!',
      'lowercase-1!',
      'UPPERCASE-1!',
      'No-Digit!',
      'NoSpecial1',
    ]) {
      await setPassword(token, 'invitation', weakPassword).expect(400);
    }
    await setPassword(token, 'invitation').expect(204);
  });

  it('limits password requests per account, whatever the address', async () => {
    const { email } = await createActiveBeneficiary();
    for (let attempt = 0; attempt < 3; attempt++) {
      changeVisitorAddress();
      await forgotPassword('beneficiary', email).expect(204);
    }
    changeVisitorAddress();
    await forgotPassword('beneficiary', email).expect(429);
  });
});
