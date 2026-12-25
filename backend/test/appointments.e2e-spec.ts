import { randomInt, randomUUID } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource, In } from 'typeorm';
import {
  Appointment,
  AppointmentStatus,
} from '../src/appointments/appointment.entity.js';
import type { DaySlots } from '../src/appointments/online-booking.service.js';
import { Closure } from '../src/closures/closure.entity.js';
import {
  addDays,
  addMonths,
  getParisToday,
  getWeekdayIndex,
} from '../src/date-time/paris-time.js';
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

type Method = 'get' | 'post' | 'put' | 'delete';
type Person = { id: string; cookie: string };

describe('Appointments and availability', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let passwordHash: string;
  let administrator: Person;
  let agent: Person;
  let colleague: Person;
  let shortOfferingId: string;
  let longOfferingId: string;
  let staffOfferingId: string;
  // Un lundi différent par test : les rendez-vous d'un test ne gênent pas les autres.
  let monday: string;
  const today = getParisToday();
  const testName = `Test${Array.from({ length: 8 }, () => String.fromCharCode(97 + randomInt(26))).join('')}`;
  const createEmail = () =>
    `${testName.toLowerCase()}-${randomInt(1_000_000_000)}@example.org`;

  const send = (
    method: Method,
    path: string,
    { cookie }: { cookie: string } = { cookie: '' },
    body?: object,
  ) =>
    request(app.getHttpServer())
      [method](path)
      .set('Cookie', cookie)
      .set('X-Forwarded-For', `10.3.${randomInt(256)}.${randomInt(1, 255)}`)
      .send(body);
  const openSession = async (audience: string, identifier: string | null) =>
    (
      await send('post', '/authentication/sign-in', undefined, {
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
    const { id, staffCode } = await app
      .get(UserAccountsService, { strict: false })
      .createStaffAccount({
        role,
        status: UserAccountStatus.Active,
        firstName,
        lastName: testName,
        email: createEmail(),
        passwordHash,
        agentPermissions,
      });
    await dataSource
      .getRepository(UserAccount)
      .update({ id }, { twoFactorEnabled: false });
    return { id, cookie: await openSession('staff', staffCode) };
  }

  const createDetails = () => ({
    firstName: 'Aminata',
    lastName: testName,
    phoneNumber: '0612345678',
  });
  const createBeneficiary = async (
    author: Person,
    email?: string,
  ): Promise<string> =>
    (
      await send('post', '/beneficiaries', author, {
        ...createDetails(),
        email,
        sendInvitation: false,
      }).expect(201)
    ).body.beneficiaryId;
  async function createSignedInBeneficiary(referent = agent): Promise<Person> {
    const email = createEmail();
    const id = await createBeneficiary(referent, email);
    await dataSource
      .getRepository(UserAccount)
      .update({ id }, { passwordHash, status: UserAccountStatus.Active });
    return { id, cookie: await openSession('beneficiary', email) };
  }

  const book = (
    author: Person,
    beneficiaryId: string,
    startTime: string,
    changes = {},
  ) =>
    send('post', '/appointments', author, {
      beneficiaryId,
      serviceOfferingId: longOfferingId,
      day: monday,
      startTime,
      ...changes,
    });
  const bookOnline = (startTime: string, changes = {}) =>
    send('post', '/public-appointments', undefined, {
      ...createDetails(),
      email: createEmail(),
      serviceOfferingId: longOfferingId,
      day: monday,
      startTime,
      ...changes,
    });
  const createAppointment = async (
    author = agent,
    startTime = '09:00',
    beneficiaryId?: string,
  ): Promise<string> =>
    (
      await book(
        author,
        beneficiaryId ?? (await createBeneficiary(author, createEmail())),
        startTime,
      ).expect(201)
    ).body.id;
  const findAppointment = (id: string) =>
    dataSource.getRepository(Appointment).findOneByOrFail({ id });
  const act = (action: string, id: string, author: Person, body: object = {}) =>
    send('post', `/appointments/${id}/${action}`, author, body);
  const freeTimes = ({ slots }: DaySlots) =>
    slots
      .filter(({ isAvailable }) => isAvailable)
      .map(({ startTime }) => startTime);
  async function findFreeTimes(
    path: string,
    day = monday,
    viewer?: Person,
  ): Promise<string[]> {
    const { body } = await send(
      'get',
      `${path}${path.includes('?') ? '&' : '?'}firstDay=${day}&lastDay=${day}`,
      viewer,
    ).expect(200);
    return body.length > 0 ? freeTimes(body[0]) : [];
  }
  const findPublicTimes = (day = monday) =>
    findFreeTimes(
      `/public-available-slots?serviceOfferingId=${longOfferingId}`,
      day,
    );
  const findAgentTimes = (viewer: Person, agentId = viewer.id) =>
    findFreeTimes(
      `/appointments/available-slots?serviceOfferingId=${longOfferingId}&agentId=${agentId}`,
      monday,
      viewer,
    );

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    passwordHash = await app
      .get(PasswordHasher, { strict: false })
      .hash(PASSWORD);
    administrator = await createStaffMember(UserRole.Administrator, 'Mariam');
    agent = await createStaffMember(UserRole.Agent, 'Aïcha', [
      AgentPermission.ReassignAppointments,
    ]);
    colleague = await createStaffMember(UserRole.Agent, 'Karim');
    const offering = { title: testName, description: '', priceInCents: null };
    [shortOfferingId, longOfferingId, staffOfferingId] = (
      await dataSource.getRepository(ServiceOffering).save([
        { ...offering, durationInMinutes: 15, isBookableOnline: true },
        { ...offering, durationInMinutes: 60, isBookableOnline: true },
        { ...offering, durationInMinutes: 60, isBookableOnline: false },
      ])
    ).map(({ id }) => id);
    monday = addDays(today, 7 - getWeekdayIndex(today) + 7);
  });
  beforeEach(async () => {
    mailbox.clear();
    await dataSource.getRepository(Appointment).delete({
      serviceOfferingId: In([shortOfferingId, longOfferingId, staffOfferingId]),
    });
  });
  afterAll(async () => {
    await deleteTestAccounts(
      dataSource,
      await dataSource
        .getRepository(UserAccount)
        .findBy({ lastName: testName }),
    );
    await dataSource.getRepository(ServiceOffering).delete({ title: testName });
    await app.close();
  });

  it('keeps each route for the right people', async () => {
    const beneficiary = await createSignedInBeneficiary();
    const id = randomUUID();
    const staffRoutes: [Method, string][] = [
      ['get', '/appointments'],
      ['get', '/appointments/agents'],
      ['post', '/appointments'],
      ['post', `/appointments/${id}/cancel`],
      ['get', '/availability'],
      ['put', '/availability/week'],
    ];
    for (const [method, path] of staffRoutes) {
      await send(method, path).expect(401);
      await send(method, path, beneficiary).expect(403);
    }
    await send('post', '/reassignments', agent, {}).expect(403);
    await send('get', '/availability', administrator).expect(403);
    await send('get', '/my-appointments', agent).expect(403);
    await send('get', '/my-appointments').expect(401);
  });

  it('proposes the slots of the opening hours, from tomorrow to the booking limit', async () => {
    expect(await findPublicTimes()).toEqual([
      '09:00',
      '10:00',
      '11:00',
      '14:00',
      '15:00',
      '16:00',
    ]);
    expect(await findPublicTimes(addDays(monday, 6))).toEqual([]);
    const search = (
      firstDay: string,
      lastDay: string,
      serviceOfferingId = longOfferingId,
    ) =>
      send(
        'get',
        `/public-available-slots?serviceOfferingId=${serviceOfferingId}&firstDay=${firstDay}&lastDay=${lastDay}`,
      );
    const { body } = await search(today, addDays(today, 3)).expect(200);
    expect(body.map(({ day }: DaySlots) => day)).toEqual(
      [1, 2, 3].map((dayCount) => addDays(today, dayCount)),
    );
    expect(
      (
        await search(
          addDays(addMonths(today, 3), 1),
          addMonths(today, 4),
        ).expect(200)
      ).body,
    ).toEqual([]);
    await search(today, addDays(today, 63)).expect(400);
    await search(monday, addDays(monday, -1)).expect(400);
    await search(monday, monday, staffOfferingId).expect(404);
  });

  it('follows the week, absences and blocked slots of the agent, and the closures of the agency', async () => {
    const newAgent = await createStaffMember(UserRole.Agent, 'Inès');
    const days = Array.from({ length: 7 }, (_, index) =>
      index === 0
        ? {
            isOpen: true,
            periods: [
              { startTime: '16:00', endTime: '19:00' },
              { startTime: '08:00', endTime: '10:00' },
            ],
          }
        : { isOpen: false, periods: [] },
    );
    await send('put', '/availability/week', newAgent, { days }).expect(204);
    // L'agenda du personnel suit la semaine de l'agent, même hors des horaires d'ouverture.
    expect(await findAgentTimes(newAgent)).toEqual([
      '08:00',
      '09:00',
      '16:00',
      '17:00',
      '18:00',
    ]);
    await send('put', '/availability/week', newAgent, {
      days: days.slice(1),
    }).expect(400);

    const blockedSlot = {
      day: monday,
      startTime: '08:30',
      endTime: '09:15',
      reason: 'Formation',
    };
    const blocked = await send(
      'post',
      '/availability/blocked-slots',
      newAgent,
      blockedSlot,
    ).expect(201);
    expect(await findAgentTimes(newAgent)).toEqual(['16:00', '17:00', '18:00']);
    await send('post', '/availability/blocked-slots', newAgent, {
      ...blockedSlot,
      endTime: '08:00',
    }).expect(400);
    await send(
      'delete',
      `/availability/blocked-slots/${blocked.body.id}`,
      agent,
    ).expect(404);
    await send(
      'delete',
      `/availability/blocked-slots/${blocked.body.id}`,
      newAgent,
    ).expect(204);

    const absence = {
      firstDay: addDays(monday, -1),
      lastDay: monday,
      reason: 'Congés',
    };
    // Terminée : gardée en base, mais plus proposée dans la liste.
    await send('post', '/availability/absences', newAgent, {
      ...absence,
      firstDay: addDays(today, -2),
      lastDay: addDays(today, -1),
    }).expect(201);
    const absent = await send(
      'post',
      '/availability/absences',
      newAgent,
      absence,
    ).expect(201);
    expect(await findAgentTimes(newAgent)).toEqual([]);
    const { body } = await send('get', '/availability', newAgent).expect(200);
    expect(body.absences).toEqual([{ id: absent.body.id, ...absence }]);
    expect(body.blockedSlots).toEqual([]);
    expect(body.days[0].periods[0].startTime).toBe('08:00');
    await send(
      'delete',
      `/availability/absences/${absent.body.id}`,
      newAgent,
    ).expect(204);

    const closure = await dataSource
      .getRepository(Closure)
      .save({ firstDay: monday, lastDay: monday, reason: testName });
    expect(await findAgentTimes(newAgent)).toEqual([]);
    expect(await findPublicTimes()).toEqual([]);
    await dataSource.getRepository(Closure).delete({ id: closure.id });
    await dataSource
      .getRepository(UserAccount)
      .update({ id: newAgent.id }, { status: UserAccountStatus.Deactivated });
  });

  it('books online at once, creates the file and sends the confirmation', async () => {
    const email = createEmail();
    const { body } = await bookOnline('09:00', {
      email,
      notes: 'Titre de séjour',
    }).expect(201);
    expect(body).toEqual({ day: monday, startTime: '09:00' });
    const beneficiary = await dataSource
      .getRepository(UserAccount)
      .findOneByOrFail({ email });
    const appointment = await dataSource
      .getRepository(Appointment)
      .findOneByOrFail({ beneficiaryId: beneficiary.id });
    expect(appointment).toMatchObject({
      status: 'confirmed',
      startTime: '09:00',
      endTime: '10:00',
      notes: 'Titre de séjour',
    });
    expect(beneficiary.referentAgentId).toBe(appointment.agentId);
    const message = mailbox.assertSent({ to: email });
    expect(message.text).toContain('à 9 h 00');
    expect(message.text).not.toMatch(/[{}]/);
  });

  it('refuses online what is not proposed', async () => {
    for (const [startTime, changes] of [
      ['09:30', {}],
      ['12:00', {}],
      ['09:00', { day: today }],
      ['09:00', { day: addDays(addMonths(today, 3), 1) }],
      ['09:00', { day: addDays(monday, 6) }],
    ] as const)
      await bookOnline(startTime, changes).expect(409);
    await bookOnline('09:00', { serviceOfferingId: staffOfferingId }).expect(
      404,
    );
    for (const changes of [
      { email: '' },
      { phoneNumber: '' },
      { day: '2027-02-30' },
    ])
      await bookOnline('09:00', changes).expect(400);
    await bookOnline('9h').expect(400);
  });

  it('finds the existing file by email without changing nor revealing it', async () => {
    const email = createEmail();
    const id = await createBeneficiary(colleague, email);
    const { body } = await bookOnline('10:00', {
      email,
      firstName: 'Autre',
      phoneNumber: '0699999999',
    }).expect(201);
    expect(body).toEqual({ day: monday, startTime: '10:00' });
    expect(
      await dataSource.getRepository(UserAccount).findOneByOrFail({ id }),
    ).toMatchObject({ firstName: 'Aminata', phoneNumber: '0612345678' });
    // Son agent habituel est libre : c'est lui qui la reçoit.
    const appointment = await dataSource
      .getRepository(Appointment)
      .findOneByOrFail({ beneficiaryId: id });
    expect(appointment.agentId).toBe(colleague.id);
    expect(appointment.notes).toBe(
      `Coordonnées saisies en ligne : Autre ${testName}, 0699999999`,
    );
  });

  it('never gives the same agent twice, even when everyone books at the same moment', async () => {
    const agentCount = await dataSource
      .getRepository(UserAccount)
      .countBy({ role: UserRole.Agent, status: UserAccountStatus.Active });
    const responses = await Promise.all(
      Array.from({ length: agentCount + 3 }, () => bookOnline('11:00')),
    );
    // Chaque agent libre est pris une fois, et seulement les demandes en trop sont refusées.
    expect(responses.filter(({ status }) => status === 201)).toHaveLength(
      agentCount,
    );
    expect(responses.filter(({ status }) => status === 409)).toHaveLength(3);
    expect(await findPublicTimes()).not.toContain('11:00');
    const appointments = await dataSource
      .getRepository(Appointment)
      .findBy({ day: monday, startTime: '11:00' });
    expect(new Set(appointments.map(({ agentId }) => agentId)).size).toBe(
      agentCount,
    );
  });

  it('creates one file when the same person books two days at the same moment', async () => {
    const email = createEmail();
    await Promise.all(
      [0, 1, 2].map((dayCount) =>
        bookOnline('09:00', { email, day: addDays(monday, dayCount) }).expect(
          201,
        ),
      ),
    );
    const { id } = await dataSource
      .getRepository(UserAccount)
      .findOneByOrFail({ email });
    expect(
      await dataSource
        .getRepository(Appointment)
        .countBy({ beneficiaryId: id }),
    ).toBe(3);
  });

  it('lets a beneficiary book, move and cancel their own appointments only', async () => {
    const beneficiary = await createSignedInBeneficiary();
    const stranger = await createSignedInBeneficiary();
    const { body } = await send('post', '/my-appointments', beneficiary, {
      serviceOfferingId: longOfferingId,
      day: monday,
      startTime: '09:00',
    }).expect(201);
    const path = `/my-appointments/${body.id}`;
    const own = await send('get', '/my-appointments', beneficiary).expect(200);
    expect(own.body).toEqual([
      {
        id: body.id,
        day: monday,
        startTime: '09:00',
        endTime: '10:00',
        status: 'confirmed',
        serviceOffering: { id: longOfferingId, title: testName },
      },
    ]);
    expect((await send('get', '/my-appointments', stranger)).body).toEqual([]);
    await send('post', `${path}/move`, stranger, {
      day: monday,
      startTime: '10:00',
    }).expect(404);
    await send('post', `${path}/cancel`, stranger).expect(404);

    await createAppointment(agent, '10:00');
    expect(
      await findFreeTimes(`${path}/available-slots`, monday, beneficiary),
    ).toEqual(['09:00', '11:00', '14:00', '15:00', '16:00']);
    await send('post', `${path}/move`, beneficiary, {
      day: monday,
      startTime: '10:00',
    }).expect(409);
    await send('post', `${path}/move`, beneficiary, {
      day: monday,
      startTime: '14:00',
    }).expect(204);
    expect(await findAppointment(body.id)).toMatchObject({
      startTime: '14:00',
      endTime: '15:00',
      agentId: agent.id,
    });
    await send('post', `${path}/cancel`, beneficiary, { reason: '' }).expect(
      204,
    );
    expect(await findAppointment(body.id)).toMatchObject({
      status: 'cancelled',
      cancellationReason: null,
    });
    await send('post', `${path}/cancel`, beneficiary).expect(409);
    expect(await findAgentTimes(agent)).toContain('14:00');
  });

  it('refuses an online change once the time limit is reached, but not to the staff', async () => {
    const beneficiary = await createSignedInBeneficiary();
    const id = await createAppointment(agent, '09:00', beneficiary.id);
    // Demain à 00:00 : toujours dans moins de 24 h, et toujours à venir.
    await dataSource
      .getRepository(Appointment)
      .update(
        { id },
        { day: addDays(today, 1), startTime: '00:00', endTime: '01:00' },
      );
    await send('post', `/my-appointments/${id}/move`, beneficiary, {
      day: monday,
      startTime: '14:00',
    }).expect(409);
    await send('post', `/my-appointments/${id}/cancel`, beneficiary).expect(
      409,
    );
    await act('cancel', id, agent, { reason: 'Agent indisponible' }).expect(
      204,
    );
  });

  it('lets an agent book for the people they follow, in their own agenda', async () => {
    const [ownId, otherId] = [
      await createBeneficiary(agent),
      await createBeneficiary(colleague),
    ];
    await book(agent, ownId, '09:00', {
      serviceOfferingId: staffOfferingId,
    }).expect(201);
    await book(agent, ownId, '09:15', {
      serviceOfferingId: shortOfferingId,
    }).expect(409);
    await book(agent, ownId, '11:30').expect(409);
    await book(agent, otherId, '10:00').expect(404);
    await book(agent, ownId, '10:00', { agentId: colleague.id }).expect(403);
    await book(administrator, ownId, '10:00').expect(409);
    await book(administrator, ownId, '10:00', { agentId: colleague.id }).expect(
      201,
    );
    mailbox.assertNotSent();
  });

  it('shows each agent their agenda, and all of them to the administrator, contact details masked', async () => {
    const [ownId, otherId] = [
      await createAppointment(agent),
      await createAppointment(colleague),
    ];
    const readAgenda = async (viewer: Person, filter = '') =>
      (
        await send(
          'get',
          `/appointments?firstDay=${monday}&lastDay=${addDays(monday, 6)}${filter}`,
          viewer,
        ).expect(200)
      ).body;
    const own = await readAgenda(agent);
    expect(own.map(({ id }: Appointment) => id)).toEqual([ownId]);
    expect(own[0]).toMatchObject({
      agent: { id: agent.id },
      beneficiary: { phoneNumber: '0612345678', hasAccount: false },
      latestCaseFileReference: null,
    });
    expect(
      (await send('get', `/appointments/${ownId}`, agent).expect(200)).body,
    ).toEqual(own[0]);
    await send('get', `/appointments/${otherId}`, agent).expect(404);
    expect(await readAgenda(agent, `&agentId=${colleague.id}`)).toEqual([]);
    const all = await readAgenda(administrator);
    expect(all.map(({ id }: Appointment) => id)).toEqual(
      expect.arrayContaining([ownId, otherId]),
    );
    expect(all[0].beneficiary.phoneNumber).toBe('••••••••78');
    for (const [action, body] of [
      ['move', { day: monday, startTime: '10:00' }],
      ['cancel', { reason: 'Autre' }],
    ] as const)
      await act(action, otherId, agent, body).expect(404);
  });

  it('gives the permission to manage the agendas of the colleagues', async () => {
    const helper = await createStaffMember(UserRole.Agent, 'Léa', [
      AgentPermission.ManageOtherAgendas,
    ]);
    const id = await createAppointment(agent);
    await act('move', id, helper, { day: monday, startTime: '15:00' }).expect(
      204,
    );
    await act('reassign', id, helper, { agentId: colleague.id }).expect(403);
    await book(helper, await createBeneficiary(helper), '16:00', {
      agentId: agent.id,
    }).expect(201);
    expect(
      (
        await send(
          'get',
          `/appointments?firstDay=${monday}&lastDay=${monday}`,
          helper,
        )
      ).body,
    ).toEqual([]);
    await dataSource
      .getRepository(UserAccount)
      .update({ id: helper.id }, { status: UserAccountStatus.Deactivated });
  });

  it('moves, reassigns and cancels an appointment, and tells the beneficiary when the time changes', async () => {
    const id = await createAppointment(agent);
    mailbox.clear();
    await createAppointment(colleague, '10:00');
    mailbox.clear();
    // Un déplacement peut chevaucher l'ancien créneau du même rendez-vous.
    await act('move', id, agent, { day: monday, startTime: '09:30' }).expect(
      204,
    );
    expect(
      mailbox.assertSent({ subject: 'Votre rendez-vous a été modifié' }).text,
    ).toContain('9 h 30');
    mailbox.clear();
    await act('reassign', id, agent, { agentId: colleague.id }).expect(409);
    await act('reassign', id, agent, { agentId: administrator.id }).expect(409);
    await act('move', id, agent, { day: monday, startTime: '15:00' }).expect(
      204,
    );
    mailbox.clear();
    await act('reassign', id, agent, { agentId: colleague.id }).expect(204);
    mailbox.assertNotSent();
    expect(await findAppointment(id)).toMatchObject({
      agentId: colleague.id,
      startTime: '15:00',
    });
    await act('cancel', id, colleague, {}).expect(400);
    await act('cancel', id, colleague, { reason: 'Agent indisponible' }).expect(
      204,
    );
    expect(mailbox.assertSent({}).subject).toContain('est annulé');
    await act('move', id, colleague, {
      day: monday,
      startTime: '16:00',
    }).expect(409);
  });

  it('marks an appointment only once it has started', async () => {
    const id = await createAppointment(agent);
    await act('attendance', id, agent, { status: 'completed' }).expect(409);
    await dataSource
      .getRepository(Appointment)
      .update({ id }, { day: addDays(today, -3) });
    await act('cancel', id, agent, { reason: 'Autre' }).expect(409);
    await act('attendance', id, agent, { status: 'confirmed' }).expect(400);
    await act('attendance', id, agent, { status: 'absent' }).expect(204);
    expect((await findAppointment(id)).status).toBe(AppointmentStatus.Absent);
  });

  it('reassigns people with their appointments: everything, or nothing', async () => {
    const beneficiaryIds = [
      await createBeneficiary(agent),
      await createBeneficiary(agent),
    ];
    const [freeId, takenId] = [
      await createAppointment(agent, '09:00', beneficiaryIds[0]),
      await createAppointment(agent, '10:00', beneficiaryIds[1]),
    ];
    await createAppointment(colleague, '10:00');
    const target = { beneficiaryIds, agentId: colleague.id };
    const { body } = await send(
      'post',
      '/reassignments/preview',
      administrator,
      target,
    ).expect(200);
    expect(
      body.map(({ id, isSlotFree }: { id: string; isSlotFree: boolean }) => [
        id,
        isSlotFree,
      ]),
    ).toEqual([
      [freeId, true],
      [takenId, false],
    ]);
    const reassign = (transfers: object[], newAppointments: object[] = []) =>
      send('post', '/reassignments', administrator, {
        ...target,
        transfers,
        newAppointments,
      });
    await reassign([
      { appointmentId: freeId },
      { appointmentId: takenId },
    ]).expect(409);
    await reassign([{ appointmentId: randomUUID() }]).expect(409);
    const transfers = [
      { appointmentId: freeId },
      { appointmentId: takenId, day: monday, startTime: '14:00' },
    ];
    const newAppointment = {
      beneficiaryId: beneficiaryIds[0],
      serviceOfferingId: staffOfferingId,
      day: monday,
      startTime: '14:00',
    };
    // Le même créneau choisi deux fois : personne ne change d'agent.
    await reassign(transfers, [newAppointment]).expect(409);
    await reassign(transfers, [
      { ...newAppointment, beneficiaryId: randomUUID() },
    ]).expect(400);
    expect((await findAppointment(freeId)).agentId).toBe(agent.id);
    await reassign(transfers, [
      { ...newAppointment, startTime: '15:00' },
    ]).expect(204);
    expect(
      await dataSource.getRepository(Appointment).findOneByOrFail({
        serviceOfferingId: staffOfferingId,
      }),
    ).toMatchObject({
      agentId: colleague.id,
      beneficiaryId: beneficiaryIds[0],
      startTime: '15:00',
      endTime: '16:00',
    });
    expect(await findAppointment(takenId)).toMatchObject({
      agentId: colleague.id,
      startTime: '14:00',
    });
    await send('get', `/beneficiaries/${beneficiaryIds[0]}`, colleague).expect(
      200,
    );
  });

  it('gives the appointments of a suspended agent to the substitute, then back', async () => {
    const [absentAgent, substitute] = [
      await createStaffMember(UserRole.Agent, 'Nadia'),
      await createStaffMember(UserRole.Agent, 'Paul'),
    ];
    const beneficiaryId = await createBeneficiary(absentAgent);
    const [freeId, takenId] = [
      await createAppointment(absentAgent, '09:00', beneficiaryId),
      await createAppointment(absentAgent, '10:00', beneficiaryId),
    ];
    await createAppointment(substitute, '10:00');
    const block = (action: string, body: object = {}) =>
      send(
        'post',
        `/staff-accounts/${absentAgent.id}/${action}`,
        administrator,
        body,
      );
    await block('suspend', {
      substituteAccountId: substitute.id,
      reason: 'Congé',
    }).expect(200, {
      transferredAppointmentCount: 1,
      remainingAppointmentCount: 1,
    });
    expect((await findAppointment(freeId)).agentId).toBe(substitute.id);
    // Le rendez-vous en conflit reste visible du suppléant, qui peut le déplacer ou l'annuler.
    const agenda = await send(
      'get',
      `/appointments?firstDay=${monday}&lastDay=${monday}`,
      substitute,
    ).expect(200);
    expect(agenda.body.map(({ id }: Appointment) => id)).toContain(takenId);
    await block('reactivate').expect(204);
    expect(await findAppointment(freeId)).toMatchObject({
      agentId: absentAgent.id,
      replacedAgentId: null,
    });

    await block('deactivate', { reason: 'Démission' }).expect(204);
    const reassignment = {
      beneficiaryIds: [beneficiaryId],
      agentId: colleague.id,
      transfers: [{ appointmentId: freeId }],
      newAppointments: [],
    };
    await send('post', '/reassignments', administrator, reassignment).expect(
      409,
    );
    await send('post', '/reassignments', administrator, {
      ...reassignment,
      transfers: [{ appointmentId: freeId }, { appointmentId: takenId }],
    }).expect(204);
    await dataSource
      .getRepository(UserAccount)
      .update({ id: substitute.id }, { status: UserAccountStatus.Deactivated });
  });
});
