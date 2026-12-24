import { randomInt, randomUUID } from 'node:crypto';
import { readdir, rm } from 'node:fs/promises';
import { PasswordHasher } from '@nestjs/authentication';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { ActivityLogEntry } from '../src/activity-log/activity-log-entry.entity.js';
import { CaseFileType } from '../src/case-file-types/case-file-type.entity.js';
import { CaseFile } from '../src/case-files/case-file.entity.js';
import { UploadLink } from '../src/case-files/upload-link.entity.js';
import {
  AgentPermission,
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
const DOCUMENTS_DIRECTORY = process.env.DOCUMENTS_DIRECTORY!;
const PDF = Buffer.from('%PDF-1.7 contenu de test');
const NOTE = 'Premier rendez-vous fait, il reste le justificatif de domicile.';

type Method = 'get' | 'post' | 'put' | 'delete';
type Person = { id: string; cookie: string; email: string };
type Named = { id: string; name: string };

describe('Case files and documents', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let passwordHash: string;
  let administrator: Person;
  let agent: Person;
  let colleague: Person;
  let beneficiary: Person;
  let caseFileTypeId: string;
  const testName = `Test${Array.from({ length: 8 }, () => String.fromCharCode(97 + randomInt(26))).join('')}`;
  const createEmail = () =>
    `${testName.toLowerCase()}-${randomInt(1_000_000_000)}@example.org`;
  const NOBODY = { cookie: '' };

  const send = (
    method: Method,
    path: string,
    { cookie }: { cookie: string } = NOBODY,
    body?: object,
  ) =>
    request(app.getHttpServer())
      [method](path)
      .set('Cookie', cookie)
      .set('X-Forwarded-For', `10.4.${randomInt(256)}.${randomInt(1, 255)}`)
      .send(body);
  const upload = (
    path: string,
    { cookie }: { cookie: string },
    {
      content = PDF,
      name = 'Pièce à vérifier.pdf',
      requestedDocumentId = '',
      method = 'post' as Method,
      access = '',
    } = {},
  ) => {
    const call = request(app.getHttpServer())
      [method](path)
      .set('Cookie', cookie)
      .set('X-Upload-Access', access)
      .set('X-Forwarded-For', `10.4.${randomInt(256)}.${randomInt(1, 255)}`)
      .attach('file', content, name);
    return requestedDocumentId
      ? call.field('requestedDocumentId', requestedDocumentId)
      : call;
  };
  const openSession = async (audience: string, identifier: string | null) =>
    (
      await send('post', '/authentication/sign-in', NOBODY, {
        audience,
        identifier,
        password: PASSWORD,
      }).expect(200)
    )
      .get('Set-Cookie')![0]
      .split(';')[0];

  async function createStaffMember(
    role: UserRole.Agent | UserRole.Administrator,
    firstName: string,
    agentPermissions: AgentPermission[] = [],
  ): Promise<Person> {
    const email = createEmail();
    const { id, staffCode } = await app
      .get(UserAccountsService, { strict: false })
      .createStaffAccount({
        role,
        status: UserAccountStatus.Active,
        firstName,
        lastName: testName,
        email,
        passwordHash,
        agentPermissions,
      });
    await dataSource
      .getRepository(UserAccount)
      .update({ id }, { twoFactorEnabled: false });
    return { id, email, cookie: await openSession('staff', staffCode) };
  }
  const createBeneficiary = async (
    author = agent,
    email?: string,
  ): Promise<string> =>
    (
      await send('post', '/beneficiaries', author, {
        firstName: 'Aminata',
        lastName: testName,
        phoneNumber: '0612345678',
        email,
        sendInvitation: false,
      }).expect(201)
    ).body.beneficiaryId;
  async function createSignedInBeneficiary(author = agent): Promise<Person> {
    const email = createEmail();
    const id = await createBeneficiary(author, email);
    await dataSource
      .getRepository(UserAccount)
      .update({ id }, { passwordHash, status: UserAccountStatus.Active });
    return { id, email, cookie: await openSession('beneficiary', email) };
  }
  const open = async (
    beneficiaryId = beneficiary.id,
    author = agent,
  ): Promise<string> =>
    (
      await send('post', '/case-files', author, {
        beneficiaryId,
        caseFileTypeId,
      }).expect(201)
    ).body.id;
  const read = async (id: string, viewer = agent) =>
    (await send('get', `/case-files/${id}`, viewer).expect(200)).body;
  const requestDocuments = async (
    id: string,
    names: string[],
  ): Promise<string[]> => {
    await send('post', `/case-files/${id}/requested-documents`, agent, {
      names,
    }).expect(204);
    const { requestedDocuments } = await read(id);
    return names.map(
      (name) =>
        requestedDocuments.find((document: Named) => document.name === name).id,
    );
  };
  const act = (
    id: string,
    path: string,
    author = agent,
    body?: object,
    method: Method = 'post',
  ) => send(method, `/case-files/${id}/${path}`, author, body);
  const countFiles = async () =>
    (await readdir(DOCUMENTS_DIRECTORY).catch(() => [])).length;

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    passwordHash = await app
      .get(PasswordHasher, { strict: false })
      .hash(PASSWORD);
    administrator = await createStaffMember(UserRole.Administrator, 'Mariam');
    agent = await createStaffMember(UserRole.Agent, 'Aïcha', [
      AgentPermission.CloseCaseFiles,
    ]);
    colleague = await createStaffMember(UserRole.Agent, 'Karim');
    beneficiary = await createSignedInBeneficiary();
    ({ id: caseFileTypeId } = await dataSource
      .getRepository(CaseFileType)
      .save({
        name: testName,
        steps: [
          { title: 'Constitution', expectedDocuments: ['Passeport', 'Bail'] },
          { title: 'Dépôt', expectedDocuments: ['Convocation'] },
        ],
      }));
  });
  beforeEach(() => mailbox.clear());
  afterAll(async () => {
    await deleteTestAccounts(
      dataSource,
      await dataSource
        .getRepository(UserAccount)
        .findBy({ lastName: testName }),
    );
    await dataSource.getRepository(CaseFileType).delete({ id: caseFileTypeId });
    await rm(DOCUMENTS_DIRECTORY, { recursive: true, force: true });
    await app.close();
  });

  it('keeps each route for the right people', async () => {
    const id = await open();
    for (const [method, path] of [
      ['get', '/case-files'],
      ['get', '/case-files/counts'],
      ['get', `/case-files/${id}`],
      ['post', '/case-files'],
      ['post', `/case-files/${id}/upload-links`],
    ] as const) {
      await send(method, path).expect(401);
      await send(method, path, beneficiary).expect(403);
    }
    await send('get', '/my-case-files').expect(401);
    await send('get', '/my-documents', agent).expect(403);
    // L'administrateur supervise la liste, sans ouvrir le contenu.
    await send('get', `/case-files/${id}`, administrator).expect(403);
    await act(id, 'internal-notes', administrator, { text: 'Note' }).expect(
      403,
    );
    const { body } = await send(
      'get',
      `/case-files?search=${testName}`,
      administrator,
    ).expect(200);
    expect(body.caseFiles[0]).toMatchObject({
      id,
      access: 'supervision',
      currentStepTitle: 'Constitution',
    });
    // Un autre agent n'apprend pas que le dossier existe.
    await send('get', `/case-files/${id}`, colleague).expect(404);
    await act(id, 'reports', colleague, {
      title: 'Titre',
      text: 'Texte',
    }).expect(404);
  });

  it('opens a case file with the steps of its type and consecutive references', async () => {
    const ids = await Promise.all([open(), open(), open()]);
    const references: string[] = (
      await Promise.all(ids.map((id) => read(id)))
    ).map(({ reference }) => reference);
    for (const reference of references)
      expect(reference).toMatch(/^RAD-\d{4}-\d{4}$/);
    const numbers = references
      .map((reference) => Number(reference.slice(-4)))
      .sort((first, second) => first - second);
    expect(numbers).toEqual([numbers[0], numbers[0] + 1, numbers[0] + 2]);
    expect(await read(ids[0])).toMatchObject({
      title: testName,
      access: 'responsible',
      steps: [
        { title: 'Constitution', isCurrent: true, completedAt: null },
        { title: 'Dépôt', isCurrent: false },
      ],
      suggestedDocuments: ['Passeport', 'Bail'],
      beneficiary: { email: beneficiary.email, hasAccount: true },
    });
    await send('post', '/case-files', colleague, {
      beneficiaryId: beneficiary.id,
      caseFileTypeId,
    }).expect(404);
    await send('post', '/case-files', agent, {
      beneficiaryId: beneficiary.id,
      caseFileTypeId: randomUUID(),
    }).expect(404);
  });

  it('finds a person by the reference of a case file', async () => {
    const beneficiaryId = await createBeneficiary();
    await open(beneficiaryId);
    const { reference } = await read(await open(beneficiaryId));
    const { body } = await send(
      'get',
      `/beneficiaries?search=${reference.toLowerCase()}`,
      agent,
    ).expect(200);
    expect(body.beneficiaries).toMatchObject([
      { id: beneficiaryId, latestCaseFileReference: reference },
    ]);
    expect(
      (
        await send(
          'get',
          `/beneficiaries?search=${reference}`,
          colleague,
        ).expect(200)
      ).body.totalCount,
    ).toBe(0);
  });

  it('follows a document from the request to the end of the step', async () => {
    const id = await open();
    const [passportId, leaseId] = await requestDocuments(id, [
      'Passeport',
      'Bail',
    ]);
    const email = mailbox.assertSent({ to: beneficiary.email });
    expect(email.text).toContain('Passeport, Bail');
    expect(email.text).toContain('/espace-beneficiaire/deposer-une-piece');
    await act(id, 'requested-documents', agent, {
      names: ['passeport'],
    }).expect(409);
    const { steps, suggestedDocuments } = await read(id);
    expect(suggestedDocuments).toEqual([]);
    await act(id, `steps/${steps[1].id}/complete`).expect(409);
    await act(id, `steps/${steps[0].id}/complete`).expect(409);

    await upload(`/my-case-files/${id}/documents`, beneficiary, {
      requestedDocumentId: passportId,
    }).expect(204);
    await upload(`/my-case-files/${id}/documents`, beneficiary, {
      requestedDocumentId: passportId,
    }).expect(409);
    const [passport] = (await read(id)).requestedDocuments;
    expect(passport).toMatchObject({
      status: 'received',
      document: {
        name: 'Pièce à vérifier.pdf',
        channel: 'online',
        mediaType: 'application/pdf',
      },
    });
    const content = await act(
      id,
      `documents/${passport.document.id}/content`,
      agent,
      undefined,
      'get',
    ).expect(200);
    expect(content.body).toEqual(PDF);
    expect(content.headers).toMatchObject({
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
      'content-type': 'application/pdf',
    });
    // Le bénéficiaire ne rouvre pas ce qu'il a envoyé.
    await send(
      'get',
      `/my-documents/${passport.document.id}/content`,
      beneficiary,
    ).expect(404);

    mailbox.clear();
    await act(id, `requested-documents/${passportId}/refuse`, agent, {
      reason: 'Document illisible',
    }).expect(204);
    expect(mailbox.assertSent({ to: beneficiary.email }).text).toContain(
      'Document illisible',
    );
    const own = await send('get', `/my-case-files/${id}`, beneficiary).expect(
      200,
    );
    expect(own.body.requestedDocuments[0]).toEqual({
      id: passportId,
      name: 'Passeport',
      status: 'awaited',
      refusalReason: 'Document illisible',
    });
    const fileCount = await countFiles();
    await upload(`/my-case-files/${id}/documents`, beneficiary, {
      requestedDocumentId: passportId,
    }).expect(204);
    // Le fichier refusé laisse sa place au nouveau ; sa trace reste.
    expect(await countFiles()).toBe(fileCount);
    const sent = (await send('get', '/my-documents', beneficiary)).body
      .sentDocuments;
    expect(
      sent.slice(0, 2).map(({ status }: { status: string }) => status),
    ).toEqual(['received', 'refused']);
    await act(id, `requested-documents/${passportId}/verify`).expect(204);
    await act(id, `requested-documents/${passportId}/refuse`, agent, {
      reason: 'Trop tard',
    }).expect(409);

    await upload(
      `/case-files/${id}/requested-documents/${leaseId}/agency-copy`,
      agent,
    ).expect(204);
    await upload(
      `/case-files/${id}/requested-documents/${leaseId}/agency-copy`,
      agent,
      { method: 'put', name: 'Bon bail.pdf' },
    ).expect(204);
    expect(await countFiles()).toBe(fileCount + 1);
    await act(id, `steps/${steps[0].id}/complete`).expect(409);
    await act(id, `requested-documents/${leaseId}/verify`).expect(204);
    await upload(
      `/case-files/${id}/requested-documents/${leaseId}/agency-copy`,
      agent,
      { method: 'put' },
    ).expect(409);
    await act(id, `steps/${steps[0].id}/complete`).expect(204);
    expect(await read(id)).toMatchObject({
      currentStepTitle: 'Dépôt',
      suggestedDocuments: ['Convocation'],
    });
  });

  it('withdraws a request made by mistake, before anything is received', async () => {
    const id = await open();
    const [mistakeId, receivedId] = await requestDocuments(id, [
      'Erreur',
      'Bail',
    ]);
    await upload(`/my-case-files/${id}/documents`, beneficiary, {
      requestedDocumentId: receivedId,
    }).expect(204);
    await act(
      id,
      `requested-documents/${receivedId}`,
      agent,
      undefined,
      'delete',
    ).expect(409);
    await act(
      id,
      `requested-documents/${mistakeId}`,
      agent,
      undefined,
      'delete',
    ).expect(204);
    expect((await read(id)).requestedDocuments).toHaveLength(1);
  });

  it('refuses a disguised, oversized or missing file and leaves nothing on the disk', async () => {
    const id = await open();
    const fileCount = await countFiles();
    const path = `/my-case-files/${id}/documents`;
    await upload(path, beneficiary, {
      content: Buffer.from('<script>'),
      name: 'passeport.pdf',
    }).expect(415);
    await upload(path, beneficiary, {
      content: Buffer.from('\0\0\0\x18ftypheic', 'latin1'),
      name: 'photo.heic',
    }).expect(415);
    await upload(path, beneficiary, {
      content: Buffer.concat([PDF, Buffer.alloc(10 * 1024 * 1024)]),
    }).expect(413);
    await upload(path, beneficiary, {
      content: Buffer.concat([PDF, Buffer.alloc(51 * 1024 * 1024)]),
    }).expect(413);
    await send('post', path, beneficiary, {}).expect(400);
    await upload(path, beneficiary, {
      requestedDocumentId: randomUUID(),
    }).expect(404);
    await upload(path, await createSignedInBeneficiary()).expect(404);
    expect(await countFiles()).toBe(fileCount);
    await upload(path, beneficiary, { name: '../../secret.exe' }).expect(204);
    expect((await read(id)).additionalDocuments[0].name).toBe('secret.pdf');
  });

  it('accepts only one of two documents sent at the same moment', async () => {
    const id = await open();
    const [requestedDocumentId] = await requestDocuments(id, ['Passeport']);
    const fileCount = await countFiles();
    const responses = await Promise.all(
      [1, 2, 3].map(() =>
        upload(`/my-case-files/${id}/documents`, beneficiary, {
          requestedDocumentId,
        }),
      ),
    );
    expect(responses.filter(({ status }) => status === 204)).toHaveLength(1);
    expect(responses.filter(({ status }) => status === 409)).toHaveLength(2);
    expect(await countFiles()).toBe(fileCount + 1);
  });

  it('never shows internal writings to the beneficiary', async () => {
    const id = await open();
    await act(id, 'internal-notes', agent, {
      text: 'Observation confidentielle',
    }).expect(201);
    await act(id, 'reports', agent, {
      title: 'Premier rendez-vous',
      text: 'Point sur la situation.',
    }).expect(201);
    await act(
      id,
      'sharing',
      agent,
      { mode: 'all_agents', question: 'Question confidentielle ?' },
      'put',
    ).expect(204);
    await act(id, 'opinions', colleague, { text: 'Avis confidentiel' }).expect(
      201,
    );
    await act(id, 'transfer', agent, {
      agentId: colleague.id,
      note: `${NOTE} confidentielle`,
      isBeneficiaryInformed: true,
    }).expect(204);
    const own = await send('get', '/my-case-files', beneficiary).expect(200);
    expect(JSON.stringify(own.body)).not.toMatch(/confidentiel/i);
    const caseFile = own.body.find((file: { id: string }) => file.id === id);
    expect(caseFile).toMatchObject({
      agentName: 'Karim T.',
      agentChange: { previousAgentName: 'Aïcha T.' },
      reports: [{ title: 'Premier rendez-vous' }],
    });
    await send(
      'get',
      `/my-case-files/${id}`,
      await createSignedInBeneficiary(),
    ).expect(404);
  });

  it('shares a case file for an opinion, read-only and without contact details', async () => {
    const id = await open();
    const share = (body: object) => act(id, 'sharing', agent, body, 'put');
    await share({
      mode: 'selected_agents',
      invitedAgentIds: [agent.id],
      question: 'Question ?',
    }).expect(409);
    await share({
      mode: 'selected_agents',
      invitedAgentIds: [],
      question: 'Question ?',
    }).expect(400);
    await share({ mode: 'all_agents' }).expect(400);
    await act(id, 'opinions', agent, { text: 'Avis' }).expect(409);
    await share({
      mode: 'selected_agents',
      invitedAgentIds: [colleague.id],
      question: 'Question ?',
    }).expect(204);
    const shared = await read(id, colleague);
    expect(shared).toMatchObject({
      access: 'invited',
      sharing: {
        question: 'Question ?',
        invitedAgents: [{ id: colleague.id }],
      },
    });
    expect(shared.beneficiary).not.toHaveProperty('email');
    await act(id, 'internal-notes', colleague, { text: 'Note' }).expect(403);
    await act(id, 'sharing', colleague, { mode: 'private' }, 'put').expect(403);
    await act(id, 'transfer', colleague, {
      agentId: colleague.id,
      note: NOTE,
      isBeneficiaryInformed: false,
    }).expect(403);
    await act(id, 'opinions', colleague, { text: 'Oui' }).expect(201);
    expect(
      (
        await send('get', '/case-files?tab=shared', colleague)
      ).body.caseFiles.map((file: Named) => file.id),
    ).toEqual([id]);
    expect(
      (await send('get', '/case-files/counts', colleague)).body.shared,
    ).toBe(1);
    await share({ mode: 'private' }).expect(204);
    await send('get', `/case-files/${id}`, colleague).expect(404);
    expect((await read(id)).opinions).toHaveLength(1);
  });

  it('transfers a case file with a note: the previous agent loses it at once', async () => {
    const id = await open();
    const transfer = (author: Person, agentId: string, note = NOTE) =>
      act(id, 'transfer', author, {
        agentId,
        note,
        isBeneficiaryInformed: false,
      });
    await transfer(agent, colleague.id, 'Trop court').expect(400);
    await transfer(agent, agent.id).expect(409);
    await transfer(agent, administrator.id).expect(409);
    await transfer(agent, colleague.id).expect(204);
    await send('get', `/case-files/${id}`, agent).expect(404);
    expect((await read(id, colleague)).transfers[0]).toMatchObject({
      note: NOTE,
      previousAgent: { id: agent.id },
      author: { id: agent.id },
    });
    expect(
      (await send('get', `/my-case-files/${id}`, beneficiary)).body.agentChange,
    ).toBeNull();
    await transfer(administrator, agent.id).expect(204);
    expect((await read(id)).transfers).toHaveLength(2);
  });

  it('closes a case file for good, with the permission', async () => {
    const id = await open(await createBeneficiary(colleague), colleague);
    await act(id, 'close', colleague, { text: 'Résumé' }).expect(403);
    const ownId = await open();
    await requestDocuments(ownId, ['Passeport']);
    await act(ownId, 'close', agent, { text: 'Demande déposée.' }).expect(204);
    const closed = await read(ownId);
    expect(closed).toMatchObject({
      reports: [
        { title: "Clôture de l'accompagnement", text: 'Demande déposée.' },
      ],
      currentStepTitle: null,
    });
    expect(closed.closedAt).not.toBeNull();
    await act(ownId, 'internal-notes', agent, { text: 'Note' }).expect(409);
    await act(ownId, 'transfer', administrator, {
      agentId: colleague.id,
      note: NOTE,
      isBeneficiaryInformed: false,
    }).expect(409);
    await upload(`/my-case-files/${ownId}/documents`, beneficiary).expect(409);
    const { body } = await send(
      'get',
      `/case-files?tab=closed&beneficiaryId=${beneficiary.id}`,
      agent,
    ).expect(200);
    expect(body.caseFiles.map((file: Named) => file.id)).toContain(ownId);
  });

  it('gives the case files of a suspended agent to the substitute, except transfer and closing', async () => {
    const [absentAgent, substitute] = [
      await createStaffMember(UserRole.Agent, 'Nadia'),
      await createStaffMember(UserRole.Agent, 'Paul', [
        AgentPermission.CloseCaseFiles,
      ]),
    ];
    const beneficiaryId = await createBeneficiary(absentAgent);
    const id = await open(beneficiaryId, absentAgent);
    await send('get', `/case-files/${id}`, substitute).expect(404);
    await send(
      'post',
      `/staff-accounts/${absentAgent.id}/suspend`,
      administrator,
      { substituteAccountId: substitute.id, reason: 'Congé' },
    ).expect(200);
    expect(await read(id, substitute)).toMatchObject({ access: 'substitute' });
    await act(id, 'internal-notes', substitute, {
      text: 'Suivi assuré',
    }).expect(201);
    await act(id, 'close', substitute, { text: 'Résumé' }).expect(403);
    await act(id, 'transfer', substitute, {
      agentId: colleague.id,
      note: NOTE,
      isBeneficiaryInformed: false,
    }).expect(403);
    // Un dossier ouvert pendant l'absence appartient à l'agent remplacé.
    const newId = await open(beneficiaryId, substitute);
    expect(
      (await dataSource.getRepository(CaseFile).findOneByOrFail({ id: newId }))
        .agentId,
    ).toBe(absentAgent.id);
    await send(
      'post',
      `/staff-accounts/${absentAgent.id}/reactivate`,
      administrator,
    ).expect(204);
    await send('get', `/case-files/${newId}`, substitute).expect(404);
  });

  it('associates the members of a family, only among the people the agent follows', async () => {
    const id = await open();
    const [relativeId, strangerId] = [
      await createBeneficiary(),
      await createBeneficiary(colleague),
    ];
    const associate = (beneficiaryId: string) =>
      act(id, 'associated-beneficiaries', agent, { beneficiaryId });
    await associate(strangerId).expect(404);
    await associate(beneficiary.id).expect(409);
    await associate(relativeId).expect(204);
    await associate(relativeId).expect(409);
    const { body } = await send(
      'get',
      `/case-files?beneficiaryId=${relativeId}`,
      agent,
    );
    expect(body.caseFiles.map((file: Named) => file.id)).toEqual([id]);
    await act(
      id,
      `associated-beneficiaries/${relativeId}`,
      agent,
      undefined,
      'delete',
    ).expect(204);
    expect((await read(id)).associatedBeneficiaries).toEqual([]);
  });

  it('plans follow-up actions and checks them off', async () => {
    const id = await open();
    const { body } = await act(id, 'follow-up-actions', agent, {
      day: '2027-02-01',
      action: 'Relancer',
    }).expect(201);
    await act(
      id,
      `follow-up-actions/${body.id}`,
      agent,
      { isDone: true },
      'put',
    ).expect(204);
    await act(
      await open(),
      `follow-up-actions/${body.id}`,
      agent,
      { isDone: false },
      'put',
    ).expect(404);
    expect((await read(id)).followUpActions).toEqual([
      { id: body.id, day: '2027-02-01', action: 'Relancer', isDone: true },
    ]);
  });

  it('provides a document the beneficiary can download, until it is withdrawn', async () => {
    const id = await open();
    await upload(`/case-files/${id}/provided-documents`, agent, {
      name: 'Récépissé été.pdf',
    }).expect(204);
    const findProvided = async () =>
      (
        await send('get', '/my-documents', beneficiary)
      ).body.providedDocuments.filter(
        ({ name }: Named) => name === 'Récépissé été.pdf',
      );
    const [document] = await findProvided();
    const download = await send(
      'get',
      `/my-documents/${document.id}/content`,
      beneficiary,
    ).expect(200);
    expect(download.headers['content-disposition']).toBe(
      `inline; filename*=UTF-8''${encodeURIComponent('Récépissé été.pdf')}`,
    );
    await send(
      'get',
      `/my-documents/${document.id}/content`,
      await createSignedInBeneficiary(),
    ).expect(404);
    const fileCount = await countFiles();
    await act(
      id,
      `provided-documents/${document.id}`,
      agent,
      undefined,
      'delete',
    ).expect(204);
    expect(await findProvided()).toEqual([]);
    expect(await countFiles()).toBe(fileCount - 1);
  });

  describe('upload link', () => {
    let email: string;
    let id: string;
    let token: string;
    const call = (action: string, body: object) =>
      send('post', `/upload-links/${action}`, NOBODY, body);
    const readCode = () =>
      /: (\d{6})/.exec(
        mailbox.assertSent({ to: email, subject: /code/i }).text as string,
      )![1];
    const finish = (access: string) =>
      send('post', '/upload-links/finish').set('X-Upload-Access', access);

    beforeEach(async () => {
      email = createEmail();
      id = await open(await createBeneficiary(agent, email));
      const { body } = await act(id, 'upload-links').expect(201);
      token = body.url.split('/').pop();
      mailbox.clear();
    });

    it('receives documents once, after the code sent by email', async () => {
      const [requestedDocumentId] = await requestDocuments(id, ['Passeport']);
      // Sans compte, l'e-mail de demande contient lui aussi un lien d'envoi.
      expect(mailbox.assertSent({ to: email }).text).toMatch(/\/depot\/\S{43}/);
      mailbox.clear();
      expect((await call('check', { token }).expect(200)).body).toMatchObject({
        status: 'active',
        maskedEmail: expect.stringContaining('••••'),
      });
      await call('send-code', { token }).expect(204);
      const code = readCode();
      await call('verify-code', {
        token,
        code: code === '000000' ? '000001' : '000000',
      }).expect(400);
      const { body } = await call('verify-code', { token, code }).expect(200);
      expect(body.requestedDocuments).toEqual([
        { id: requestedDocumentId, name: 'Passeport' },
      ]);
      await call('verify-code', { token, code }).expect(400);

      const access = body.accessToken;
      await upload('/upload-links/documents', NOBODY).expect(401);
      await upload('/upload-links/documents', NOBODY, { access: token }).expect(
        401,
      );
      await finish(access).expect(409);
      await upload('/upload-links/documents', NOBODY, {
        access,
        requestedDocumentId,
      }).expect(204);
      await upload('/upload-links/documents', NOBODY, { access }).expect(204);
      await finish(access).expect(204);
      await upload('/upload-links/documents', NOBODY, { access }).expect(401);
      expect((await call('check', { token })).body).toEqual({ status: 'used' });
      const caseFile = await read(id);
      expect(caseFile.requestedDocuments[0]).toMatchObject({
        status: 'received',
        document: { channel: 'upload_link' },
      });
      expect(caseFile.additionalDocuments).toHaveLength(1);
      const entry = await dataSource
        .getRepository(ActivityLogEntry)
        .findOneByOrFail({
          action: 'Document envoyé avec un lien sécurisé : Passeport',
          subject: `${caseFile.reference} · Aminata ${testName}`,
        });
      expect(entry.authorName).toBe(`Aminata ${testName}`);
    });

    it('stops after five wrong codes', async () => {
      await call('send-code', { token }).expect(204);
      const code = readCode();
      const wrongCode = code === '000000' ? '000001' : '000000';
      for (let attempt = 0; attempt < 5; attempt += 1)
        await call('verify-code', { token, code: wrongCode }).expect(400);
      await call('verify-code', { token, code }).expect(400);
    });

    it('answers expired, revoked or unknown, and gives no access', async () => {
      await dataSource
        .getRepository(UploadLink)
        .update({ caseFileId: id }, { expiresAt: new Date(Date.now() - 1000) });
      expect((await call('check', { token })).body).toEqual({
        status: 'expired',
      });
      await call('send-code', { token }).expect(400);
      const { body } = await act(id, 'upload-links').expect(201);
      const newToken = body.url.split('/').pop();
      expect((await read(id)).uploadLinkExpiresAt).toBe(body.expiresAt);
      await act(id, 'upload-links', agent, undefined, 'delete').expect(204);
      expect((await call('check', { token: newToken })).body).toEqual({
        status: 'unknown',
      });
      await act(await open(await createBeneficiary()), 'upload-links').expect(
        409,
      );
    });
  });

  it('tells the history of a person, without the documents of a colleague', async () => {
    const id = await open();
    await requestDocuments(id, ['Passeport']);
    await upload(`/my-case-files/${id}/documents`, beneficiary, {
      name: `${testName}.pdf`,
    }).expect(204);
    const { reference } = await read(id);
    const findLabels = async () =>
      (
        await send(
          'get',
          `/beneficiaries/${beneficiary.id}/history`,
          agent,
        ).expect(200)
      ).body.map(({ label }: { label: string }) => label);
    expect(await findLabels()).toEqual(
      expect.arrayContaining([
        `Ouverture du dossier ${reference} · ${testName}`,
        `Document reçu : ${testName}.pdf`,
      ]),
    );
    await act(id, 'transfer', agent, {
      agentId: colleague.id,
      note: NOTE,
      isBeneficiaryInformed: false,
    }).expect(204);
    const labels = await findLabels();
    expect(labels).toContain(
      `Dossier ${reference} transféré à Karim ${testName}`,
    );
    expect(labels).not.toContain(`Document reçu : ${testName}.pdf`);
    await send(
      'get',
      `/beneficiaries/${beneficiary.id}/history`,
      colleague,
    ).expect(404);
  });
});
