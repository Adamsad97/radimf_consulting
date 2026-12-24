import { randomInt, randomUUID } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource } from 'typeorm';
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

type Method = 'get' | 'post' | 'put';
type StaffMember = { id: string; cookie: string };

describe('Beneficiaries', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let passwordHash: string;
  let administrator: StaffMember;
  let agent: StaffMember;
  let otherAgent: StaffMember;
  // Nom propre à cette exécution : retrouve et efface seulement les données de ce test.
  const testName = `Test${Array.from({ length: 8 }, () => String.fromCharCode(97 + randomInt(26))).join('')}`;
  const createEmail = () =>
    `${testName.toLowerCase()}-${randomInt(1_000_000_000)}@example.org`;
  const createPhoneNumber = () =>
    `06${String(randomInt(100_000_000)).padStart(8, '0')}`;

  const send = (
    method: Method,
    path: string,
    { cookie }: { cookie: string },
    body?: object,
  ) =>
    request(app.getHttpServer())[method](path).set('Cookie', cookie).send(body);
  const signIn = (audience: string, identifier: string | null) =>
    request(app.getHttpServer())
      .post('/authentication/sign-in')
      .set('X-Forwarded-For', `10.2.${randomInt(256)}.${randomInt(1, 255)}`)
      .send({ audience, identifier, password: PASSWORD });

  async function createStaffMember(
    role: UserRole.Agent | UserRole.Administrator,
    firstName: string,
  ): Promise<StaffMember> {
    const { id, staffCode } = await app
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
      .update({ id }, { twoFactorEnabled: false });
    const response = await signIn('staff', staffCode).expect(200);
    return { id, cookie: response.get('Set-Cookie')![0].split(';')[0] };
  }

  const createDetails = (changes = {}) => ({
    firstName: 'Aminata',
    lastName: testName,
    phoneNumber: createPhoneNumber(),
    sendInvitation: false,
    ...changes,
  });
  const createBeneficiary = async (
    author: StaffMember,
    changes = {},
  ): Promise<string> =>
    (
      await send(
        'post',
        '/beneficiaries',
        author,
        createDetails(changes),
      ).expect(201)
    ).body.beneficiaryId;
  const search = async (viewer: StaffMember, filters = '') =>
    (
      await send(
        'get',
        `/beneficiaries?search=${testName}&pageSize=100${filters}`,
        viewer,
      ).expect(200)
    ).body;
  const findIds = async (viewer: StaffMember, filters = '') =>
    (await search(viewer, filters)).beneficiaries.map(
      ({ id }: UserAccount) => id,
    );
  const reassign = (beneficiaryIds: string[], agentId: string) =>
    send('post', '/reassignments', administrator, {
      beneficiaryIds,
      agentId,
      transfers: [],
      newAppointments: [],
    });
  const readToken = (email: string) =>
    new URL(
      mailbox.assertSent({ to: email }).text!.match(/http\S+/)![0],
    ).searchParams.get('jeton');
  const activate = (token: string | null) =>
    request(app.getHttpServer())
      .post('/authentication/set-password')
      .send({ token, purpose: 'invitation', password: PASSWORD });
  const readActions = async (): Promise<string[]> =>
    (
      await send(
        'get',
        `/activity-log?audience=staff&search=${testName}&pageSize=100`,
        administrator,
      ).expect(200)
    ).body.entries.map(({ action }: { action: string }) => action);

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    passwordHash = await app
      .get(PasswordHasher, { strict: false })
      .hash(PASSWORD);
    administrator = await createStaffMember(UserRole.Administrator, 'Mariam');
    agent = await createStaffMember(UserRole.Agent, 'Aïcha');
    otherAgent = await createStaffMember(UserRole.Agent, 'Karim');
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

  it('requires a session, and keeps the assignments for administrators', async () => {
    const id = await createBeneficiary(agent);
    const paths: [Method, string][] = [
      ['get', '/beneficiaries/counts-by-agent'],
      ['post', '/reassignments'],
      ['post', `/beneficiaries/${id}/reveal`],
    ];
    for (const [method, path] of paths)
      await send(method, path, agent).expect(403);
    for (const [method, path] of [
      ...paths,
      ['get', '/beneficiaries'],
      ['get', `/beneficiaries/${id}`],
      ['post', '/beneficiaries'],
    ] as [Method, string][])
      await send(method, path, { cookie: '' }).expect(401);
  });

  it('creates a person without email, followed by the agent who created the file', async () => {
    const id = await createBeneficiary(agent, {
      phoneNumber: '+33 6 12 34 56 78',
      referentAgentId: otherAgent.id,
    });
    const { body } = await send('get', `/beneficiaries/${id}`, agent).expect(
      200,
    );
    expect(body).toMatchObject({
      email: null,
      phoneNumber: '0612345678',
      hasAccount: false,
      isInvitationPending: false,
      referentAgent: { id: agent.id, status: 'active' },
    });
    expect(Object.keys(body.referentAgent)).toEqual([
      'id',
      'firstName',
      'lastName',
      'status',
    ]);
    await send('post', `/beneficiaries/${id}/invite`, agent).expect(409);
    mailbox.assertNotSent();
  });

  it.each([
    ['no phone number', { phoneNumber: '' }],
    ['a wrong phone number', { phoneNumber: '0612' }],
    ['a wrong email', { email: 'wrong' }],
    ['an invitation without email', { sendInvitation: true }],
    ['no choice about the invitation', { sendInvitation: undefined }],
    ['a wrong agent id', { referentAgentId: 'karim' }],
  ])('refuses a file with %s', async (_description, changes) => {
    await send(
      'post',
      '/beneficiaries',
      administrator,
      createDetails(changes),
    ).expect(400);
  });

  it('hides from an agent the people followed by a colleague', async () => {
    const id = await createBeneficiary(otherAgent);
    expect(await findIds(agent)).not.toContain(id);
    expect(await findIds(agent, `&referentAgentId=${otherAgent.id}`)).toEqual(
      [],
    );
    await send('get', `/beneficiaries/${id}`, agent).expect(404);
    await send('put', `/beneficiaries/${id}`, agent, createDetails()).expect(
      404,
    );
    await send('post', `/beneficiaries/${id}/invite`, agent).expect(404);
    expect(await findIds(administrator)).toContain(id);
  });

  it('masks the contact details for the administrator, and records their consultation', async () => {
    const email = createEmail();
    const id = await createBeneficiary(agent, {
      email,
      phoneNumber: '0612345678',
    });
    const response = await send(
      'get',
      `/beneficiaries/${id}`,
      administrator,
    ).expect(200);
    expect(response.body).toMatchObject({
      phoneNumber: '••••••••78',
      email: 't••••@example.org',
      areContactDetailsMasked: true,
    });
    await send('post', `/beneficiaries/${id}/reveal`, administrator, {
      field: 'email',
    }).expect(200, { value: email });
    expect((await readActions())[0]).toBe("E-mail d'un bénéficiaire affiché");
    await send('post', `/beneficiaries/${id}/reveal`, administrator, {
      field: 'passwordHash',
    }).expect(400);
  });

  it('searches by name in any order, without accents, or by phone number', async () => {
    const phoneNumber = createPhoneNumber();
    const id = await createBeneficiary(agent, {
      firstName: 'Zoé',
      phoneNumber,
    });
    const searchIds = async (text: string) =>
      (
        await send(
          'get',
          `/beneficiaries?search=${encodeURIComponent(text)}`,
          agent,
        ).expect(200)
      ).body.beneficiaries.map((found: UserAccount) => found.id);
    expect(await searchIds(`zoe ${testName}`)).toEqual([id]);
    expect(await searchIds(`${testName.toUpperCase()} ZOÉ`)).toEqual([id]);
    expect(await searchIds(phoneNumber.replace(/(..)(?=.)/g, '$1 '))).toContain(
      id,
    );
    expect(await searchIds('%%')).toEqual([]);
    await send('get', '/beneficiaries?search=a', agent).expect(400);
  });

  it('filters, sorts and paginates the directory', async () => {
    const [unassignedId, withEmailId] = [
      await createBeneficiary(administrator, { firstName: 'Élie' }),
      await createBeneficiary(administrator, {
        firstName: 'Eva',
        email: createEmail(),
        referentAgentId: otherAgent.id,
      }),
    ];
    expect(await findIds(administrator, '&referentAgentId=unassigned')).toEqual(
      [unassignedId],
    );
    expect(
      await findIds(administrator, `&referentAgentId=${otherAgent.id}`),
    ).toContain(withEmailId);
    const withoutEmailIds = await findIds(
      administrator,
      '&situation=without-email',
    );
    expect(withoutEmailIds).toContain(unassignedId);
    expect(withoutEmailIds).not.toContain(withEmailId);
    const { beneficiaries, totalCount } = await search(administrator);
    const firstNames = beneficiaries.map(
      ({ firstName }: UserAccount) => firstName,
    );
    expect(firstNames).toEqual(
      [...firstNames].sort((first, second) =>
        first.localeCompare(second, 'fr'),
      ),
    );
    const secondPage = await send(
      'get',
      `/beneficiaries?search=${testName}&page=2&pageSize=1`,
      administrator,
    ).expect(200);
    expect(
      secondPage.body.beneficiaries.map(({ id }: UserAccount) => id),
    ).toEqual([beneficiaries[1].id]);
    expect(secondPage.body.totalCount).toBe(totalCount);
    for (const wrongFilter of [
      'situation=other',
      'referentAgentId=karim',
      'page=0',
      'pageSize=101',
    ])
      await send('get', `/beneficiaries?${wrongFilter}`, administrator).expect(
        400,
      );
  });

  it('invites, invites again at the corrected address, then the person has an account', async () => {
    const [firstEmail, secondEmail] = [createEmail(), createEmail()];
    const details = createDetails({ email: firstEmail, sendInvitation: true });
    const { body } = await send(
      'post',
      '/beneficiaries',
      agent,
      details,
    ).expect(201);
    expect(body.isInvitationSent).toBe(true);
    const path = `/beneficiaries/${body.beneficiaryId}`;
    expect((await send('get', path, agent)).body).toMatchObject({
      hasAccount: false,
      isInvitationPending: true,
    });
    await send('put', path, agent, { ...details, email: secondEmail }).expect(
      200,
      { isInvitationSent: true },
    );
    await activate(readToken(firstEmail)).expect(400);
    await activate(readToken(secondEmail)).expect(204);
    expect((await send('get', path, agent)).body).toMatchObject({
      hasAccount: true,
      isInvitationPending: false,
    });
    expect(await findIds(agent, '&situation=with-account')).toEqual([
      body.beneficiaryId,
    ]);
    await send('post', `${path}/invite`, agent).expect(409);
    await send('put', path, agent, { ...details, email: '' }).expect(409);
    await send('put', path, agent, {
      ...details,
      email: secondEmail,
      firstName: 'Awa',
    }).expect(200, { isInvitationSent: null });
    expect((await readActions())[0]).toBe(
      "Coordonnées d'un bénéficiaire modifiées",
    );
  });

  it('refuses an email already used, on creation and on update', async () => {
    const email = createEmail();
    await createBeneficiary(agent, { email });
    const otherId = await createBeneficiary(agent);
    await send(
      'post',
      '/beneficiaries',
      agent,
      createDetails({ email }),
    ).expect(409);
    await send(
      'put',
      `/beneficiaries/${otherId}`,
      agent,
      createDetails({ email }),
    ).expect(409);
  });

  it('keeps the file when the invitation cannot be sent', async () => {
    const mailServer = vi
      .spyOn(mailbox, 'send')
      .mockRejectedValue(new Error('Mail server unavailable'));
    const { body } = await send(
      'post',
      '/beneficiaries',
      agent,
      createDetails({ email: createEmail(), sendInvitation: true }),
    ).expect(201);
    mailServer.mockRestore();
    expect(body.isInvitationSent).toBe(false);
    expect(
      (await send('get', `/beneficiaries/${body.beneficiaryId}`, agent)).body
        .isInvitationPending,
    ).toBe(false);
    await send(
      'post',
      `/beneficiaries/${body.beneficiaryId}/invite`,
      agent,
    ).expect(204);
  });

  it('signs in by phone number, unless two accounts share it', async () => {
    const phoneNumber = createPhoneNumber();
    const createActiveAccount = async () => {
      const email = createEmail();
      await createBeneficiary(agent, {
        email,
        phoneNumber,
        sendInvitation: true,
      });
      await activate(readToken(email)).expect(204);
      return email;
    };
    await createBeneficiary(agent, { phoneNumber });
    await createActiveAccount();
    await signIn('beneficiary', phoneNumber).expect(200);
    const secondEmail = await createActiveAccount();
    await signIn('beneficiary', phoneNumber).expect(401);
    await signIn('beneficiary', secondEmail).expect(200);
  });

  it('reassigns people to an active agent: all of them, or none', async () => {
    const ids = [
      await createBeneficiary(agent),
      await createBeneficiary(administrator),
    ];
    await reassign([...ids, randomUUID()], otherAgent.id).expect(404);
    await reassign([...ids, otherAgent.id], otherAgent.id).expect(404);
    expect(await findIds(otherAgent)).not.toContain(ids[0]);
    await reassign(ids, administrator.id).expect(409);
    await reassign([], otherAgent.id).expect(400);
    await reassign(ids, otherAgent.id).expect(204);
    expect(await findIds(otherAgent)).toEqual(expect.arrayContaining(ids));
    await send('get', `/beneficiaries/${ids[0]}`, agent).expect(404);
    expect((await readActions()).slice(0, 2).sort()).toEqual([
      `Bénéficiaire confié à Karim ${testName} (auparavant : Aïcha ${testName})`,
      `Bénéficiaire confié à Karim ${testName} (non affecté auparavant)`,
    ]);
    const { body } = await send(
      'get',
      '/beneficiaries/counts-by-agent',
      administrator,
    ).expect(200);
    expect(body).toContainEqual({
      agentId: otherAgent.id,
      beneficiaryCount: (
        await search(administrator, `&referentAgentId=${otherAgent.id}`)
      ).totalCount,
    });
  });

  it('gives the people of a suspended agent to the substitute, then back', async () => {
    const [absentAgent, firstSubstitute, secondSubstitute] = [
      await createStaffMember(UserRole.Agent, 'Nadia'),
      await createStaffMember(UserRole.Agent, 'Paul'),
      await createStaffMember(UserRole.Agent, 'Fatou'),
    ];
    const id = await createBeneficiary(absentAgent);
    const block = (
      action: string,
      blockedAgent: StaffMember,
      body: object = {},
    ) =>
      send(
        'post',
        `/staff-accounts/${blockedAgent.id}/${action}`,
        administrator,
        body,
      ).expect(action === 'suspend' ? 200 : 204);
    await block('suspend', absentAgent, {
      substituteAccountId: firstSubstitute.id,
      reason: 'Congé',
    });
    expect(await findIds(firstSubstitute)).toEqual([id]);
    // Le suppléant est absent à son tour : le suivant reprend aussi les personnes qu'il suivait en remplacement.
    await block('suspend', firstSubstitute, {
      substituteAccountId: secondSubstitute.id,
      reason: 'Congé',
    });
    expect(await findIds(secondSubstitute)).toEqual([id]);
    await block('deactivate', secondSubstitute, { reason: 'Démission' });
    expect((await readActions())[0]).toContain('suppléant à choisir pour');
    await block('reactivate', absentAgent);
    expect(
      (await send('get', `/beneficiaries/${id}`, administrator)).body
        .referentAgent,
    ).toMatchObject({ id: absentAgent.id, status: 'active' });
    await block('deactivate', absentAgent, { reason: 'Démission' });
    expect(
      await findIds(administrator, `&referentAgentId=${absentAgent.id}`),
    ).toEqual([id]);
    await reassign([id], absentAgent.id).expect(409);
    await reassign([id], agent.id).expect(204);
    await send('get', `/beneficiaries/${id}`, agent).expect(200);
  });
});
