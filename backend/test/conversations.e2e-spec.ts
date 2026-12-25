import { randomInt } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { PasswordHasher } from '@nestjs/authentication';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { Appointment } from '../src/appointments/appointment.entity.js';
import { CaseFileType } from '../src/case-file-types/case-file-type.entity.js';
import { RequestedDocument } from '../src/case-files/case-file-document.entity.js';
import { addDays, getParisToday } from '../src/date-time/paris-time.js';
import { ScheduledTasksService } from '../src/scheduled-tasks/scheduled-tasks.service.js';
import { ServiceOffering } from '../src/service-offerings/service-offering.entity.js';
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
const PDF = Buffer.from('%PDF-1.7 contenu de test');

type Method = 'get' | 'post';
type Person = { id: string; cookie: string; email: string };

describe('Conversations, notifications and automatic reminders', () => {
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
      .set('X-Forwarded-For', `10.5.${randomInt(256)}.${randomInt(1, 255)}`)
      .send(body);
  const sendFile = (
    conversationId: string,
    { cookie }: Person,
    fields: Record<string, string> = {},
    content = PDF,
  ) =>
    request(app.getHttpServer())
      .post(`/conversations/${conversationId}/messages`)
      .set('Cookie', cookie)
      .field(fields)
      .attach('file', content, 'Bail signé.pdf');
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
        agentPermissions:
          role === UserRole.Agent ? [AgentPermission.CloseCaseFiles] : [],
      });
    await dataSource
      .getRepository(UserAccount)
      .update({ id }, { twoFactorEnabled: false });
    return { id, email, cookie: await openSession('staff', staffCode) };
  }
  const createBeneficiary = async (email?: string): Promise<string> =>
    (
      await send('post', '/beneficiaries', agent, {
        firstName: 'Aminata',
        lastName: testName,
        phoneNumber: '0612345678',
        email,
        sendInvitation: false,
      }).expect(201)
    ).body.beneficiaryId;
  async function createSignedInBeneficiary(): Promise<Person> {
    const email = createEmail();
    const id = await createBeneficiary(email);
    await dataSource
      .getRepository(UserAccount)
      .update({ id }, { passwordHash, status: UserAccountStatus.Active });
    return { id, email, cookie: await openSession('beneficiary', email) };
  }
  const openCaseFile = async (beneficiaryId = beneficiary.id) =>
    (
      await send('post', '/case-files', agent, {
        beneficiaryId,
        caseFileTypeId,
      }).expect(201)
    ).body.id as string;
  const start = async (author: Person, details: object = {}) =>
    (
      await send('post', '/conversations', author, {
        subject: 'Question',
        text: 'Bonjour',
        ...details,
      }).expect(201)
    ).body.id as string;
  const readConversation = async (id: string, viewer: Person) =>
    (await send('get', `/conversations/${id}`, viewer).expect(200)).body;
  const countUnread = async (viewer: Person) =>
    (await send('get', '/conversations/unread-count', viewer).expect(200)).body
      .unreadCount;
  const readNotifications = async (viewer: Person) =>
    (await send('get', '/my-notifications?pageSize=50', viewer).expect(200))
      .body;
  const readTexts = async (viewer: Person): Promise<string[]> =>
    (await readNotifications(viewer)).notifications.map(
      ({ text }: { text: string }) => text,
    );
  const countEmails = (email: string) => mailbox.filter({ to: email }).length;
  const runTasks = (time: string) =>
    app
      .get(ScheduledTasksService, { strict: false })
      .runDueTasks(new Date(time));

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    passwordHash = await app
      .get(PasswordHasher, { strict: false })
      .hash(PASSWORD);
    administrator = await createStaffMember(UserRole.Administrator, 'Mariam');
    agent = await createStaffMember(UserRole.Agent, 'Aïcha');
    colleague = await createStaffMember(UserRole.Agent, 'Karim');
    ({ id: caseFileTypeId } = await dataSource
      .getRepository(CaseFileType)
      .save({
        name: testName,
        steps: [{ title: 'Constitution', expectedDocuments: ['Bail'] }],
      }));
  });
  beforeEach(async () => {
    beneficiary = await createSignedInBeneficiary();
    mailbox.clear();
  });
  afterAll(async () => {
    await deleteTestAccounts(
      dataSource,
      await dataSource
        .getRepository(UserAccount)
        .findBy({ lastName: testName }),
    );
    await dataSource.getRepository(CaseFileType).delete({ id: caseFileTypeId });
    await rm(process.env.DOCUMENTS_DIRECTORY!, {
      recursive: true,
      force: true,
    });
    await app.close();
  });

  it('keeps conversations between the person and the agent who follows them', async () => {
    const id = await start(beneficiary);
    await send('get', '/conversations').expect(401);
    await send('get', '/conversations', administrator).expect(403);
    const stranger = await createSignedInBeneficiary();
    for (const intruder of [colleague, stranger]) {
      await send('get', `/conversations/${id}`, intruder).expect(404);
      await send('post', `/conversations/${id}/read`, intruder).expect(404);
      await send('post', `/conversations/${id}/messages`, intruder, {
        text: 'Bonjour',
      }).expect(404);
      const { body } = await send('get', '/conversations', intruder).expect(
        200,
      );
      expect(body.conversations.map((found: Person) => found.id)).not.toContain(
        id,
      );
    }
    // Un bénéficiaire ne peut pas écrire au nom d'un autre.
    const ownId = await start(stranger, { beneficiaryId: beneficiary.id });
    await send('get', `/conversations/${ownId}`, beneficiary).expect(404);
  });

  it('counts unread messages on each side and shows no agent name to the person', async () => {
    const before = await countUnread(agent);
    const id = await start(beneficiary);
    expect(await countUnread(agent)).toBe(before + 1);
    expect(await countUnread(beneficiary)).toBe(0);
    await send('post', `/conversations/${id}/read`, agent).expect(204);
    expect(await countUnread(agent)).toBe(before);

    await send('post', `/conversations/${id}/messages`, agent, {
      text: 'Bonjour Aminata',
    }).expect(204);
    const { body } = await send('get', '/conversations', beneficiary).expect(
      200,
    );
    expect(body).toMatchObject({
      totalCount: 1,
      conversations: [
        {
          id,
          unreadCount: 1,
          lastMessage: { isMine: false, excerpt: 'Bonjour Aminata' },
        },
      ],
    });
    const seenByPerson = await readConversation(id, beneficiary);
    expect(
      seenByPerson.messages.map(({ isMine }: { isMine: boolean }) => isMine),
    ).toEqual([true, false]);
    expect(JSON.stringify(seenByPerson)).not.toContain('Aïcha');
    expect((await readConversation(id, agent)).messages[1]).toMatchObject({
      isMine: true,
      authorName: `Aïcha ${testName}`,
    });
  });

  it('emails the person once until they read, without the content of the message', async () => {
    const id = await start(agent, {
      beneficiaryId: beneficiary.id,
      text: 'Contenu confidentiel',
    });
    await send('post', `/conversations/${id}/messages`, agent, {
      text: 'Suite',
    }).expect(204);
    expect(countEmails(beneficiary.email)).toBe(1);
    expect(JSON.stringify(mailbox.mails)).not.toContain('confidentiel');
    await send('post', `/conversations/${id}/read`, beneficiary).expect(204);
    await send('post', `/conversations/${id}/messages`, agent, {
      text: 'Encore',
    }).expect(204);
    expect(countEmails(beneficiary.email)).toBe(2);
  });

  it('refuses an empty message, and a conversation with someone who cannot read it', async () => {
    const id = await start(beneficiary);
    await send('post', `/conversations/${id}/messages`, beneficiary, {
      text: '  ',
    }).expect(400);
    for (const body of [{ subject: 'Seul' }, { text: 'Seul' }])
      await send('post', '/conversations', beneficiary, body).expect(400);
    const message = { subject: 'Question', text: 'Bonjour' };
    await send('post', '/conversations', agent, message).expect(400);
    await send('post', '/conversations', agent, {
      ...message,
      beneficiaryId: await createBeneficiary(),
    }).expect(409);
    await send('post', '/conversations', colleague, {
      ...message,
      beneficiaryId: beneficiary.id,
    }).expect(404);
  });

  it('puts the document of the person in the case file, where they cannot open it again', async () => {
    const caseFileId = await openCaseFile();
    const id = await start(beneficiary);
    await sendFile(id, beneficiary).expect(409);
    await sendFile(
      id,
      beneficiary,
      { caseFileId },
      Buffer.from('texte'),
    ).expect(415);
    await sendFile(id, beneficiary, { caseFileId, text: 'Voici' }).expect(204);
    const { messages } = await readConversation(id, beneficiary);
    expect(messages).toHaveLength(2);
    expect(messages[1]).toMatchObject({
      text: 'Voici',
      attachment: {
        name: 'Bail signé.pdf',
        mediaType: 'application/pdf',
        isDownloadable: false,
      },
    });
    await send(
      'get',
      `/conversations/${id}/messages/${messages[1].id}/attachment`,
      beneficiary,
    ).expect(404);
    const { attachment } = (await readConversation(id, agent)).messages[1];
    expect(attachment.caseFileId).toBe(caseFileId);
    await send(
      'get',
      `/case-files/${caseFileId}/documents/${attachment.caseFileDocumentId}/content`,
      agent,
    ).expect(200);
    const stranger = await createSignedInBeneficiary();
    const strangerConversationId = await start(stranger);
    await sendFile(strangerConversationId, stranger, { caseFileId }).expect(
      404,
    );
  });

  it('lets both sides open the file of the agent, and nobody else', async () => {
    const id = await start(agent, { beneficiaryId: beneficiary.id });
    await sendFile(id, agent).expect(204);
    const { messages } = await readConversation(id, beneficiary);
    const path = `/conversations/${id}/messages/${messages[1].id}/attachment`;
    expect(messages[1].attachment.isDownloadable).toBe(true);
    for (const reader of [agent, beneficiary]) {
      const { body } = await send('get', path, reader).expect(200);
      expect(Buffer.from(body)).toEqual(PDF);
    }
    await send('get', path, colleague).expect(404);
  });

  it('follows the person when they change agent, and tells everyone concerned', async () => {
    const id = await start(beneficiary);
    await send('post', '/reassignments', administrator, {
      beneficiaryIds: [beneficiary.id],
      agentId: colleague.id,
      appointments: [],
      transfers: [],
      newAppointments: [],
    }).expect(204);
    await send('get', `/conversations/${id}`, agent).expect(404);
    await send('get', `/conversations/${id}`, colleague).expect(200);
    expect((await readTexts(beneficiary))[0]).toBe(
      `Votre accompagnement est désormais suivi par Karim ${testName[0]}.`,
    );
    expect(countEmails(beneficiary.email)).toBe(1);
    expect((await readTexts(colleague))[0]).toContain('Vous suivez désormais');
    expect((await readTexts(agent))[0]).toContain(`Karim ${testName} suit`);
  });

  it('tells the substitute who they stand in for', async () => {
    await send(
      'post',
      `/staff-accounts/${colleague.id}/suspend`,
      administrator,
      {
        substituteAccountId: agent.id,
        reason: 'Congés',
      },
    ).expect(200);
    expect((await readTexts(agent))[0]).toContain(
      `Vous remplacez Karim ${testName}`,
    );
    await send(
      'post',
      `/staff-accounts/${colleague.id}/reactivate`,
      administrator,
    ).expect(204);
    colleague.cookie = await openSession(
      'staff',
      (
        await dataSource
          .getRepository(UserAccount)
          .findOneByOrFail({ id: colleague.id })
      ).staffCode,
    );
  });

  it('marks notifications as read, one or all, for their recipient only', async () => {
    for (const text of ['Première', 'Seconde'])
      await send('post', '/notifications', agent, {
        beneficiaryId: beneficiary.id,
        text,
      }).expect(204);
    expect(countEmails(beneficiary.email)).toBe(0);
    const { notifications, unreadCount } = await readNotifications(beneficiary);
    expect(unreadCount).toBe(2);
    expect(notifications.map(({ text }: { text: string }) => text)).toEqual([
      'Seconde',
      'Première',
    ]);
    const path = `/my-notifications/${notifications[0].id}/read`;
    await send('post', path, agent).expect(404);
    await send('post', path, beneficiary).expect(204);
    expect((await readNotifications(beneficiary)).unreadCount).toBe(1);
    await send('post', '/my-notifications/read-all', beneficiary).expect(204);
    expect((await readNotifications(beneficiary)).unreadCount).toBe(0);
  });

  it('lets an agent notify the people they follow, by email too', async () => {
    const notification = {
      beneficiaryId: beneficiary.id,
      text: 'Pensez à votre passeport.',
      isEmailed: true,
    };
    await send('post', '/notifications', agent, notification).expect(204);
    expect(countEmails(beneficiary.email)).toBe(1);
    expect(JSON.stringify(mailbox.mails)).toContain(
      'Pensez à votre passeport.',
    );
    await send('post', '/notifications', colleague, notification).expect(404);
    await send('post', '/notifications', beneficiary, notification).expect(403);
    await send('post', '/notifications', agent, {
      ...notification,
      text: 'a'.repeat(201),
    }).expect(400);
    await send('post', '/notifications', agent, {
      ...notification,
      beneficiaryId: await createBeneficiary(),
    }).expect(409);
  });

  it('announces what happens in a case file to the right people', async () => {
    const id = await openCaseFile();
    await send('post', `/case-files/${id}/reports`, agent, {
      title: 'Premier bilan',
      text: 'Tout avance.',
    }).expect(201);
    expect((await readTexts(beneficiary))[0]).toBe(
      'Nouveau compte rendu : Premier bilan.',
    );
    await send('post', `/case-files/${id}/transfer`, agent, {
      agentId: colleague.id,
      note: 'Premier bilan publié, il reste le bail à demander.',
      isBeneficiaryInformed: false,
    }).expect(204);
    expect(await readTexts(beneficiary)).toHaveLength(1);
    expect((await readTexts(colleague))[0]).toContain(
      'Un dossier vous est confié',
    );
    await send('post', `/case-files/${id}/close`, colleague, {
      text: 'Titre de séjour obtenu, accompagnement terminé.',
    }).expect(204);
    expect((await readTexts(beneficiary))[0]).toContain('est terminée');
    expect(countEmails(beneficiary.email)).toBe(2);
  });

  it('reminds of the appointment the day before, once, and only during the day', async () => {
    const { id: serviceOfferingId } = await dataSource
      .getRepository(ServiceOffering)
      .findOneByOrFail({});
    const tomorrow = addDays(getParisToday(), 1);
    const appointment = {
      serviceOfferingId,
      agentId: agent.id,
      beneficiaryId: beneficiary.id,
      startTime: '09:00',
      endTime: '09:30',
    };
    const appointmentRepository = dataSource.getRepository(Appointment);
    await appointmentRepository.insert([
      { ...appointment, day: tomorrow },
      { ...appointment, day: addDays(tomorrow, 1) },
      {
        ...appointment,
        day: tomorrow,
        startTime: '14:00',
        endTime: '14:30',
        isReminderPending: false,
      },
    ]);
    await runTasks('2027-01-05T08:59:00Z');
    await runTasks('2027-01-05T21:00:00Z');
    expect(countEmails(beneficiary.email)).toBe(0);
    await runTasks('2027-01-05T09:00:00Z');
    await runTasks('2027-01-05T09:05:00Z');
    expect(countEmails(beneficiary.email)).toBe(1);
    expect(await readTexts(beneficiary)).toEqual([
      expect.stringContaining('Rappel de votre rendez-vous'),
    ]);
  });

  it('reminds once of the documents still awaited, or asks the agent to call', async () => {
    const askForDocuments = async (caseFileId: string, names: string[]) => {
      await send(
        'post',
        `/case-files/${caseFileId}/requested-documents`,
        agent,
        {
          names,
        },
      ).expect(204);
      await dataSource
        .getRepository(RequestedDocument)
        .update({ caseFileId }, { reminderDay: getParisToday() });
    };
    const id = await openCaseFile();
    await askForDocuments(id, ['Attestation', 'Quittance', 'Contrat']);
    const conversationId = await start(beneficiary, { caseFileId: id });
    const { requestedDocuments } = (
      await send('get', `/case-files/${id}`, agent).expect(200)
    ).body;
    await request(app.getHttpServer())
      .post(`/my-case-files/${id}/documents`)
      .set('Cookie', beneficiary.cookie)
      .field(
        'requestedDocumentId',
        requestedDocuments.find(
          ({ name }: { name: string }) => name === 'Contrat',
        ).id,
      )
      .attach('file', PDF, 'contrat.pdf')
      .expect(204);
    await askForDocuments(await openCaseFile(await createBeneficiary()), [
      'Livret',
    ]);
    mailbox.clear();
    await runTasks('2027-01-05T09:00:00Z');
    await runTasks('2027-01-05T09:05:00Z');
    expect(countEmails(beneficiary.email)).toBe(1);
    const reminder = (await readTexts(beneficiary))[0];
    expect(reminder).toContain('Attestation, Quittance');
    expect(reminder).not.toContain('Contrat');
    const agentTexts = await readTexts(agent);
    expect(
      agentTexts.filter((text) => text.includes('téléphone')),
    ).toHaveLength(1);
    expect(agentTexts.join()).toContain('Livret');
    // Conversation liée à un dossier : le document y va sans le préciser.
    await sendFile(conversationId, beneficiary).expect(204);
  });
});
