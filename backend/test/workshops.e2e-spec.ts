import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DataSource, Like } from 'typeorm';
import { ActivityLogEntry } from '../src/activity-log/activity-log-entry.entity.js';
import { addDays, getParisToday } from '../src/date-time/paris-time.js';
import { ScheduledTasksService } from '../src/scheduled-tasks/scheduled-tasks.service.js';
import { UserRole } from '../src/user-accounts/user-account.entity.js';
import {
  WorkshopAttendance,
  WorkshopRegistration,
  WorkshopSession,
} from '../src/workshops/workshop.entity.js';
import {
  createTestApplication,
  deleteTestAccounts,
} from './create-test-application.js';
import { createTestPeople, type Person } from './create-test-people.js';

type Registration = { id: string; firstName: string; isOnWaitingList: boolean };

describe('Workshops', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let people: Awaited<ReturnType<typeof createTestPeople>>;
  let send: Awaited<ReturnType<typeof createTestPeople>>['send'];
  let administrator: Person;
  let agent: Person;
  let colleague: Person;
  let beneficiary: Person;
  const day = addDays(getParisToday(), 10);

  const createDetails = (changes = {}) => ({
    title: `Atelier ${people.lastName}`,
    description: 'Créer ses comptes.',
    day,
    startTime: '14:00',
    endTime: '16:00',
    location: 'Agence RADIMF, Poitiers',
    capacity: 2,
    facilitatorId: agent.id,
    ...changes,
  });
  const schedule = async (changes = {}): Promise<string> =>
    (
      await send(
        'post',
        '/workshop-sessions',
        administrator,
        createDetails(changes),
      ).expect(201)
    ).body.id;
  const createParticipant = (firstName = 'Ibrahim') => ({
    firstName,
    lastName: people.lastName,
    email: people.createEmail(),
    phoneNumber: '0611223344',
    specialNeeds: 'Interprète',
  });
  const registerVisitor = async (
    id: string,
    participant = createParticipant(),
  ) =>
    (
      await send(
        'post',
        `/public-workshops/${id}/registrations`,
        undefined,
        participant,
      ).expect(201)
    ).body;
  const readSession = async (id: string, viewer = administrator) =>
    (await send('get', `/workshop-sessions/${id}`, viewer).expect(200))
      .body as {
      registeredCount: number;
      waitingCount: number;
      registrations: Registration[];
    };
  const readOwn = async (id: string, person = beneficiary) =>
    (await send('get', '/my-workshops', person).expect(200)).body.find(
      (session: { id: string }) => session.id === id,
    );
  const readNotificationTexts = async (person: Person): Promise<string[]> =>
    (
      await send('get', '/my-notifications', person).expect(200)
    ).body.notifications.map(({ text }: { text: string }) => text);
  const findEmailTexts = (email: string) =>
    mailbox.filter({ to: email }).map(({ text }) => text);

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    people = await createTestPeople(app);
    ({ send } = people);
    administrator = await people.createStaffMember(
      UserRole.Administrator,
      'Mariam',
    );
    agent = await people.createStaffMember(UserRole.Agent, 'Aïcha');
    colleague = await people.createStaffMember(UserRole.Agent, 'Karim');
  });
  beforeEach(async () => {
    beneficiary = await people.createBeneficiary();
    mailbox.clear();
  });
  afterAll(async () => {
    await dataSource
      .getRepository(ActivityLogEntry)
      .delete({ subject: Like(`%${people.lastName}%`) });
    await deleteTestAccounts(dataSource, await people.findAccounts());
    await app.close();
  });

  it('lets only the administrator schedule, and the facilitator manage participants', async () => {
    for (const person of [agent, beneficiary])
      await send('post', '/workshop-sessions', person, createDetails()).expect(
        403,
      );
    const id = await schedule();
    await readSession(id, agent);
    await send('get', `/workshop-sessions/${id}`, colleague).expect(404);
    await send(
      'post',
      `/workshop-sessions/${id}/registrations`,
      colleague,
      createParticipant(),
    ).expect(404);
    await send(
      'put',
      `/workshop-sessions/${id}`,
      agent,
      createDetails(),
    ).expect(403);
    const { body } = await send(
      'get',
      '/workshop-sessions?tab=upcoming',
      colleague,
    ).expect(200);
    expect(body.totalCount).toBe(0);
    expect((await readNotificationTexts(agent))[0]).toContain(
      "Vous animez l'atelier",
    );
    await send('get', '/workshop-sessions?tab=upcoming').expect(401);
  });

  it('refuses invalid sessions', async () => {
    for (const changes of [
      { capacity: 0 },
      { endTime: '14:00' },
      { title: ' ' },
      { day: '2020-01-01' },
    ])
      await send(
        'post',
        '/workshop-sessions',
        administrator,
        createDetails(changes),
      ).expect(400);
    await send(
      'post',
      '/workshop-sessions',
      administrator,
      createDetails({ facilitatorId: beneficiary.id }),
    ).expect(409);
  });

  it('shows no participant on the public page', async () => {
    const id = await schedule({ capacity: 1 });
    await registerVisitor(id);
    await registerVisitor(id);
    const { body } = await send('get', '/public-workshops?pageSize=100').expect(
      200,
    );
    const session = body.sessions.find(
      (found: { id: string }) => found.id === id,
    );
    expect(session).toMatchObject({
      registeredCount: 1,
      waitingCount: 1,
      facilitatorName: `Aïcha ${people.lastName[0]}.`,
      isOpen: true,
    });
    expect(JSON.stringify(session)).not.toMatch(
      /Ibrahim|facilitatorId|lastManualReminder/,
    );
  });

  it('lists the next session first, or the last one on request', async () => {
    const nextId = await schedule();
    const lastId = await schedule({ day: addDays(day, 1) });
    for (const [order, expectedIds] of [
      ['', [nextId, lastId]],
      ['&order=newest', [lastId, nextId]],
    ] as const) {
      const { body } = await send(
        'get',
        `/public-workshops?pageSize=100${order}`,
      ).expect(200);
      expect(
        body.sessions
          .map(({ id }: { id: string }) => id)
          .filter((id: string) => [nextId, lastId].includes(id)),
      ).toEqual(expectedIds);
    }
  });

  it('does not tell a visitor that an address is already registered', async () => {
    const id = await schedule({ capacity: 1 });
    const participant = createParticipant();
    expect(await registerVisitor(id, participant)).toEqual({
      isOnWaitingList: false,
    });
    // Session complète : même réponse que pour une adresse inconnue, mais l'e-mail dit la vérité.
    expect(await registerVisitor(id, participant)).toEqual({
      isOnWaitingList: true,
    });
    expect(findEmailTexts(participant.email)).toHaveLength(2);
    for (const text of findEmailTexts(participant.email))
      expect(text).toContain('Votre inscription est confirmée');
    expect((await readSession(id)).registrations).toHaveLength(1);
  });

  it('never gives more places than the capacity, even at the same moment', async () => {
    const id = await schedule({ capacity: 3 });
    const results = await Promise.all(
      Array.from({ length: 8 }, () => registerVisitor(id)),
    );
    expect(
      results.filter(({ isOnWaitingList }) => !isOnWaitingList),
    ).toHaveLength(3);
    expect(await readSession(id)).toMatchObject({
      registeredCount: 3,
      waitingCount: 5,
    });
  });

  it('gives a freed place to the first person waiting', async () => {
    const id = await schedule({ capacity: 1 });
    await send(
      'post',
      `/my-workshops/${id}/registration`,
      beneficiary,
      {},
    ).expect(201);
    await send(
      'post',
      `/my-workshops/${id}/registration`,
      beneficiary,
      {},
    ).expect(409);
    const waitingPerson = await people.createBeneficiary();
    const lastPerson = await people.createBeneficiary();
    for (const person of [waitingPerson, lastPerson])
      await send('post', `/my-workshops/${id}/registration`, person, {}).expect(
        201,
      );
    expect((await readOwn(id)).registration).toEqual({ waitingRank: null });
    expect((await readOwn(id, lastPerson)).registration).toEqual({
      waitingRank: 2,
    });

    await send(
      'delete',
      `/my-workshops/${id}/registration`,
      beneficiary,
    ).expect(204);
    await send(
      'delete',
      `/my-workshops/${id}/registration`,
      beneficiary,
    ).expect(404);
    expect((await readOwn(id)).registration).toBeNull();
    expect((await readOwn(id, waitingPerson)).registration).toEqual({
      waitingRank: null,
    });
    expect((await readOwn(id, lastPerson)).registration).toEqual({
      waitingRank: 1,
    });
    expect((await readNotificationTexts(waitingPerson))[0]).toContain(
      "Une place s'est libérée",
    );
    expect(findEmailTexts(waitingPerson.email).at(-1)).toContain(
      "Une place s'est libérée",
    );
  });

  it('lets the agency add and remove people, with masked contact details', async () => {
    const id = await schedule();
    const participant = createParticipant();
    await send(
      'post',
      `/workshop-sessions/${id}/registrations`,
      agent,
      participant,
    ).expect(201);
    // Même nom avec une autre adresse : sans doute la même personne.
    await send('post', `/workshop-sessions/${id}/registrations`, agent, {
      ...participant,
      email: people.createEmail(),
    }).expect(409);
    const session = await readSession(id, agent);
    expect(session.registrations[0]).toMatchObject({
      isAddedByAgency: true,
      specialNeeds: 'Interprète',
    });
    expect(JSON.stringify(session)).not.toContain(participant.email);
    const path = `/workshop-sessions/${id}/registrations/${session.registrations[0].id}`;
    const { body } = await send('post', `${path}/reveal`, agent, {
      field: 'email',
    }).expect(200);
    expect(body.value).toBe(participant.email);
    await send('post', `${path}/reveal`, colleague, { field: 'email' }).expect(
      404,
    );
    expect(
      await dataSource.getRepository(ActivityLogEntry).existsBy({
        authorAccountId: agent.id,
        action: "E-mail d'un participant affiché",
      }),
    ).toBe(true);
    await send('put', `${path}/attendance`, agent, {
      attendance: 'present',
    }).expect(409);
    await send('delete', path, agent).expect(204);
    expect(findEmailTexts(participant.email).at(-1)).toContain(
      "Vous n'êtes plus inscrit(e)",
    );
  });

  it('informs people when the session moves, gains places or is cancelled', async () => {
    const id = await schedule({ capacity: 1 });
    const [registered, waiting] = [
      createParticipant('Awa'),
      createParticipant('Omar'),
    ];
    await registerVisitor(id, registered);
    await registerVisitor(id, waiting);
    mailbox.clear();
    await send(
      'put',
      `/workshop-sessions/${id}`,
      administrator,
      createDetails({ capacity: 1, description: '' }),
    ).expect(204);
    expect(mailbox.mails).toHaveLength(0);
    await send(
      'put',
      `/workshop-sessions/${id}`,
      administrator,
      createDetails({ capacity: 2, location: 'Mairie' }),
    ).expect(204);
    expect(findEmailTexts(registered.email)).toEqual([
      expect.stringContaining('Mairie'),
    ]);
    expect(findEmailTexts(waiting.email)).toEqual([
      expect.stringContaining('a changé'),
      expect.stringContaining("Une place s'est libérée"),
    ]);
    await send(
      'put',
      `/workshop-sessions/${id}`,
      administrator,
      createDetails({ capacity: 1 }),
    ).expect(409);
    await send('post', `/workshop-sessions/${id}/cancel`, administrator).expect(
      204,
    );
    for (const { email } of [registered, waiting])
      expect(findEmailTexts(email).at(-1)).toContain('est annulé');
    await send('post', `/workshop-sessions/${id}/cancel`, administrator).expect(
      409,
    );
    await send(
      'post',
      `/public-workshops/${id}/registrations`,
      undefined,
      createParticipant(),
    ).expect(409);
  });

  it('sends a written reminder to the chosen people', async () => {
    const id = await schedule({ capacity: 1 });
    const [registered, waiting] = [
      createParticipant('Awa'),
      createParticipant('Omar'),
    ];
    await registerVisitor(id, registered);
    const path = `/workshop-sessions/${id}/reminders`;
    await send('post', path, agent, {
      recipients: 'waiting',
      text: 'Patience',
    }).expect(409);
    await registerVisitor(id, waiting);
    mailbox.clear();
    const { body } = await send('post', path, agent, {
      recipients: 'waiting',
      text: 'Patience',
    }).expect(200);
    expect(body).toEqual({ recipientCount: 1 });
    expect(findEmailTexts(waiting.email)).toEqual([
      expect.stringContaining('Patience'),
    ]);
    expect(findEmailTexts(registered.email)).toEqual([]);
    expect(await readSession(id)).toMatchObject({
      lastManualReminder: { recipientCount: 1 },
    });
  });

  it('reminds registered people once, the day before', async () => {
    const id = await schedule({ capacity: 1 });
    const [registered, waiting] = [
      createParticipant('Awa'),
      createParticipant('Omar'),
    ];
    await registerVisitor(id, registered);
    await registerVisitor(id, waiting);
    await dataSource
      .getRepository(WorkshopSession)
      .update({ id }, { day: addDays(getParisToday(), 1) });
    mailbox.clear();
    const tasks = app.get(ScheduledTasksService, { strict: false });
    for (const time of ['2027-01-05T09:00:00Z', '2027-01-05T09:05:00Z'])
      await tasks.runDueTasks(new Date(time));
    expect(findEmailTexts(registered.email)).toEqual([
      expect.stringContaining('Rappel de votre atelier'),
    ]);
    expect(findEmailTexts(waiting.email)).toEqual([]);
  });

  it('shows the administrator every workshop of a person', async () => {
    const pastId = await schedule({ capacity: 1 });
    const upcomingId = await schedule({ capacity: 1, startTime: '13:00' });
    await registerVisitor(upcomingId);
    for (const id of [pastId, upcomingId])
      await send('post', `/my-workshops/${id}/registration`, beneficiary, {
        specialNeeds: '',
      }).expect(201);
    await dataSource
      .getRepository(WorkshopSession)
      .update({ id: pastId }, { day: addDays(getParisToday(), -1) });
    await dataSource
      .getRepository(WorkshopRegistration)
      .update(
        { sessionId: pastId },
        { attendance: WorkshopAttendance.Present },
      );
    const path = `/beneficiaries/${beneficiary.id}/workshops`;
    const { body } = await send('get', path, administrator).expect(200);
    expect(body).toMatchObject([
      { sessionId: upcomingId, isOnWaitingList: true, attendance: null },
      { sessionId: pastId, isOnWaitingList: false, attendance: 'present' },
    ]);
    await send('get', path, agent).expect(403);
  });

  it('records attendance from the day of the workshop, for registered people', async () => {
    const id = await schedule({ capacity: 1 });
    await registerVisitor(id);
    await registerVisitor(id, createParticipant('Omar'));
    await dataSource
      .getRepository(WorkshopSession)
      .update({ id }, { day: addDays(getParisToday(), -1) });
    const { registrations, ...session } = await readSession(id, agent);
    expect(session).toMatchObject({ isOpen: false, isAttendanceOpen: true });
    const recordAttendance = (registration: Registration) =>
      send(
        'put',
        `/workshop-sessions/${id}/registrations/${registration.id}/attendance`,
        agent,
        { attendance: 'present' },
      );
    await recordAttendance(registrations[0]).expect(204);
    await recordAttendance(registrations[1]).expect(404);
    expect(
      await dataSource
        .getRepository(WorkshopRegistration)
        .findOneByOrFail({ id: registrations[0].id }),
    ).toMatchObject({ attendance: 'present' });
    await send(
      'delete',
      `/workshop-sessions/${id}/registrations/${registrations[0].id}`,
      agent,
    ).expect(409);
    const { body } = await send(
      'get',
      '/workshop-sessions?tab=past&pageSize=100',
      agent,
    ).expect(200);
    expect(
      body.sessions.map((session: { id: string }) => session.id),
    ).toContain(id);
  });
});
