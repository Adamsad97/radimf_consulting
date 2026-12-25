import { randomInt, randomUUID } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource, In } from 'typeorm';
import { ActivityLogEntry } from '../src/activity-log/activity-log-entry.entity.js';
import { Appointment } from '../src/appointments/appointment.entity.js';
import { CaseFileType } from '../src/case-file-types/case-file-type.entity.js';
import { Closure } from '../src/closures/closure.entity.js';
import { MessageTemplate } from '../src/message-templates/message-template.entity.js';
import { ServiceOffering } from '../src/service-offerings/service-offering.entity.js';
import { Setting } from '../src/settings/setting.entity.js';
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
const HOLIDAY_YEAR = 2099;

describe('Settings', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let administratorCookie: string;
  let agentCookie: string;
  let administratorId: string;
  let initialSettings: Setting[];
  let initialTemplates: MessageTemplate[];
  const testName = `Réglage ${randomUUID().slice(0, 8)}`;
  const testEmails: string[] = [];

  const send = (
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    cookie = '',
    body?: object,
  ) =>
    request(app.getHttpServer())[method](path).set('Cookie', cookie).send(body);
  const readLastAction = async () =>
    (
      await dataSource.getRepository(ActivityLogEntry).findOne({
        where: { authorAccountId: administratorId },
        order: { id: 'DESC' },
      })
    )?.action;

  function createEmail() {
    const email = `settings-${randomInt(1_000_000_000)}@example.org`;
    testEmails.push(email);
    return email;
  }

  async function createStaffMember(
    role: UserRole.Agent | UserRole.Administrator,
  ) {
    const passwordHash = await app
      .get(PasswordHasher, { strict: false })
      .hash(PASSWORD);
    const account = await app
      .get(UserAccountsService, { strict: false })
      .createStaffAccount({
        role,
        status: UserAccountStatus.Active,
        firstName: 'Mariam',
        lastName: 'Réglage',
        email: createEmail(),
        passwordHash,
      });
    await dataSource
      .getRepository(UserAccount)
      .update({ id: account.id }, { twoFactorEnabled: false });
    const response = await send('post', '/authentication/sign-in', '', {
      audience: 'staff',
      identifier: account.staffCode,
      password: PASSWORD,
    }).expect(200);
    return {
      id: account.id,
      cookie: response.get('Set-Cookie')![0].split(';')[0],
    };
  }

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    initialSettings = await dataSource.getRepository(Setting).find();
    initialTemplates = await dataSource.getRepository(MessageTemplate).find();
    ({ id: administratorId, cookie: administratorCookie } =
      await createStaffMember(UserRole.Administrator));
    ({ cookie: agentCookie } = await createStaffMember(UserRole.Agent));
  });
  // Les réglages sont uniques : chaque test part des valeurs d'origine, et ceux trouvés au départ sont remis à la fin.
  beforeEach(async () => {
    mailbox.clear();
    await dataSource.getRepository(Setting).deleteAll();
    await dataSource.getRepository(MessageTemplate).deleteAll();
  });
  afterAll(async () => {
    await dataSource.getRepository(Setting).deleteAll();
    await dataSource.getRepository(Setting).insert(initialSettings);
    await dataSource.getRepository(MessageTemplate).deleteAll();
    await dataSource.getRepository(MessageTemplate).insert(initialTemplates);
    await deleteTestAccounts(
      dataSource,
      await dataSource
        .getRepository(UserAccount)
        .findBy({ email: In(testEmails) }),
    );
    await app.close();
  });

  it.each([
    ['put', '/settings/agency'],
    ['post', '/closures'],
    ['post', '/closures/public-holidays'],
    ['delete', `/closures/${randomUUID()}`],
    ['post', '/service-offerings'],
    ['put', `/service-offerings/${randomUUID()}`],
    ['delete', `/service-offerings/${randomUUID()}`],
    ['post', '/case-file-types'],
    ['put', `/case-file-types/${randomUUID()}`],
    ['delete', `/case-file-types/${randomUUID()}`],
    ['get', '/message-templates'],
    ['put', '/message-templates/invitation'],
  ] as ['get' | 'post' | 'put' | 'delete', string][])(
    'keeps %s %s for administrators',
    async (method, path) => {
      await send(
        method,
        path,
        agentCookie,
        method === 'get' ? undefined : {},
      ).expect(403);
      await send(method, path, '', method === 'get' ? undefined : {}).expect(
        401,
      );
    },
  );

  it('shows visitors only the public settings', async () => {
    const { body } = await send('get', '/public-settings').expect(200);
    expect(Object.keys(body)).toEqual([
      'agency',
      'openingHours',
      'timeLimits',
      'acceptedDocuments',
    ]);
    expect(body.agency.name).toBe('RADIMF');
    await send('get', '/settings/data-retention').expect(401);
    await send('get', '/settings/data-retention', agentCookie).expect(200);
    await send('get', '/settings/unknown', agentCookie).expect(404);
    await send('get', '/settings/toString', agentCookie).expect(404);
  });

  it('saves the agency details, cleaned, and records the change once', async () => {
    const agency = {
      name: ' RADIMF ',
      slogan: '',
      postalAddress: '12 rue Test',
      serviceArea: 'Poitiers',
      phoneNumber: '+33 6 12 34 56 78',
      email: 'Contact@Example.org',
    };
    await send('put', '/settings/agency', administratorCookie, agency).expect(
      200,
    );
    expect((await send('get', '/public-settings')).body.agency).toEqual({
      ...agency,
      name: 'RADIMF',
      phoneNumber: '06 12 34 56 78',
      email: 'contact@example.org',
    });
    expect(await readLastAction()).toBe("Coordonnées de l'agence modifiées");
    const countEntries = () =>
      dataSource
        .getRepository(ActivityLogEntry)
        .countBy({ authorAccountId: administratorId });
    const entryCount = await countEntries();
    await send('put', '/settings/agency', administratorCookie, agency).expect(
      200,
    );
    expect(await countEntries()).toBe(entryCount);
  });

  it('details the changed time limits in the log', async () => {
    const timeLimits = {
      bookingHorizonInMonths: 3,
      appointmentChangeDeadlineInHours: 48,
      documentReminderInDays: 10,
      uploadLinkLifetimeInDays: 7,
    };
    await send(
      'put',
      '/settings/time-limits',
      administratorCookie,
      timeLimits,
    ).expect(200, { value: timeLimits });
    expect(await readLastAction()).toBe(
      "Délais modifiés : modification d'un rendez-vous 24 → 48 h, relance des pièces 7 → 10 j",
    );
  });

  it('sorts the opening periods and empties the closed days', async () => {
    const closedDay = {
      isOpen: false,
      periods: [{ startTime: '09:00', endTime: '10:00' }],
    };
    const openDay = {
      isOpen: true,
      periods: [
        { startTime: '14:00', endTime: '17:00' },
        { startTime: '08:30', endTime: '12:30' },
      ],
    };
    const days = [openDay, ...Array.from({ length: 6 }, () => closedDay)];
    const { body } = await send(
      'put',
      '/settings/opening-hours',
      administratorCookie,
      { days },
    ).expect(200);
    expect(
      body.value.days[0].periods.map(
        ({ startTime }: { startTime: string }) => startTime,
      ),
    ).toEqual(['08:30', '14:00']);
    expect(body.value.days[1]).toEqual({ isOpen: false, periods: [] });
  });

  const weekWith = (...periods: [string, string][]) => ({
    days: Array.from({ length: 7 }, () => ({
      isOpen: true,
      periods: periods.map(([startTime, endTime]) => ({ startTime, endTime })),
    })),
  });
  it.each([
    [
      'agency',
      {
        name: 'RADIMF',
        serviceArea: 'Poitiers',
        phoneNumber: '12',
        email: 'a@example.org',
      },
    ],
    [
      'agency',
      {
        name: '',
        serviceArea: 'Poitiers',
        phoneNumber: '0612345678',
        email: 'a@example.org',
      },
    ],
    [
      'time-limits',
      {
        bookingHorizonInMonths: 13,
        appointmentChangeDeadlineInHours: 24,
        documentReminderInDays: 7,
        uploadLinkLifetimeInDays: 7,
      },
    ],
    [
      'time-limits',
      {
        bookingHorizonInMonths: '3',
        appointmentChangeDeadlineInHours: 24,
        documentReminderInDays: 7,
        uploadLinkLifetimeInDays: 7,
      },
    ],
    ['opening-hours', weekWith()],
    ['opening-hours', weekWith(['12:00', '09:00'])],
    ['opening-hours', weekWith(['09:00', '12:00'], ['11:00', '14:00'])],
    ['opening-hours', weekWith(['9:00', '24:00'])],
    [
      'opening-hours',
      {
        days: Array.from({ length: 7 }, () => ({ isOpen: false, periods: [] })),
      },
    ],
    ['opening-hours', { days: [] }],
    ['accepted-documents', { maximumSizeInMegabytes: 51, formats: ['pdf'] }],
    ['accepted-documents', { maximumSizeInMegabytes: 10, formats: [] }],
    ['accepted-documents', { maximumSizeInMegabytes: 10, formats: ['exe'] }],
    [
      'data-retention',
      {
        closedCaseFilesInMonths: 0,
        inactiveAccountsInMonths: null,
        activityLogInMonths: null,
      },
    ],
    ['data-retention', {}],
    ['document-refusal-reasons', { reasons: [] }],
    ['document-refusal-reasons', { reasons: ['Illisible', ' illisible '] }],
    ['document-refusal-reasons', { reasons: ['Illisible', ' '] }],
  ])('refuses invalid values for %s: %j', async (key, value) => {
    await send('put', `/settings/${key}`, administratorCookie, value).expect(
      400,
    );
  });

  it('accepts retention periods not decided yet, and gives the original lists back', async () => {
    const dataRetention = {
      closedCaseFilesInMonths: 24,
      inactiveAccountsInMonths: null,
      activityLogInMonths: 12,
    };
    await send(
      'put',
      '/settings/data-retention',
      administratorCookie,
      dataRetention,
    ).expect(200, { value: dataRetention });
    await send('put', '/settings/blocked-slot-reasons', administratorCookie, {
      reasons: [' Visite à domicile '],
    }).expect(200);
    const { body } = await send(
      'get',
      '/settings/blocked-slot-reasons',
      agentCookie,
    ).expect(200);
    expect(body.value.reasons).toEqual(['Visite à domicile']);
    expect(body.defaultValue.reasons).toContain('Formation');
  });

  it('adds and removes a closure, whose reason stays private', async () => {
    const closure = {
      firstDay: `${HOLIDAY_YEAR}-08-01`,
      lastDay: `${HOLIDAY_YEAR}-08-20`,
      reason: testName,
    };
    const { body } = await send(
      'post',
      '/closures',
      administratorCookie,
      closure,
    ).expect(201);
    expect(body).toMatchObject(closure);
    const publicClosures = await send('get', '/public-closures').expect(200);
    expect(publicClosures.body).toContainEqual({
      firstDay: closure.firstDay,
      lastDay: closure.lastDay,
    });
    expect(publicClosures.text).not.toContain(testName);
    const appointmentRepository = dataSource.getRepository(Appointment);
    const { id: serviceOfferingId } = await dataSource
      .getRepository(ServiceOffering)
      .findOneByOrFail({});
    const appointment = await appointmentRepository.save({
      beneficiaryId: administratorId,
      agentId: administratorId,
      serviceOfferingId,
      day: closure.lastDay,
      startTime: '09:00',
      endTime: '10:00',
    });
    const staffClosures = await send('get', '/closures', agentCookie).expect(
      200,
    );
    await appointmentRepository.delete({ id: appointment.id });
    expect(staffClosures.body).toContainEqual({
      ...body,
      appointmentCount: 1,
    });
    await send('delete', `/closures/${body.id}`, administratorCookie).expect(
      204,
    );
    await send('delete', `/closures/${body.id}`, administratorCookie).expect(
      404,
    );
    for (const wrongDates of [
      { firstDay: '2099-02-30' },
      { firstDay: '2099-02-10', lastDay: '2099-02-09' },
      { firstDay: 'demain' },
    ]) {
      await send('post', '/closures', administratorCookie, {
        ...wrongDates,
        reason: testName,
      }).expect(400);
    }
  });

  it('adds the public holidays once, even on a double click', async () => {
    const holidays = await dataSource.getRepository(Closure).save({
      firstDay: `${HOLIDAY_YEAR}-12-20`,
      lastDay: `${HOLIDAY_YEAR}-12-31`,
      reason: testName,
    });
    const addHolidays = () =>
      send('post', '/closures/public-holidays', administratorCookie, {
        year: HOLIDAY_YEAR,
      }).expect(201);
    const responses = await Promise.all([addHolidays(), addHolidays()]);
    const addedClosures = responses.flatMap(({ body }) => body as Closure[]);
    await dataSource
      .getRepository(Closure)
      .delete({ id: In([holidays.id, ...addedClosures.map(({ id }) => id)]) });
    // 11 jours fériés, moins Noël déjà compris dans la fermeture.
    expect(addedClosures).toHaveLength(10);
    // Une année passée n'a plus rien à fermer.
    const pastHolidays = await send(
      'post',
      '/closures/public-holidays',
      administratorCookie,
      { year: 2025 },
    ).expect(201);
    expect(pastHolidays.body).toEqual([]);
  });

  it('manages the service offerings and keeps a removed one in the database', async () => {
    const details = {
      title: testName,
      durationInMinutes: 90,
      priceInCents: 5550,
      description: '',
      isBookableOnline: true,
    };
    const { body } = await send(
      'post',
      '/service-offerings',
      administratorCookie,
      details,
    ).expect(201);
    const findPublished = async () =>
      (await send('get', '/service-offerings').expect(200)).body.find(
        ({ id }: ServiceOffering) => id === body.id,
      );
    expect(await findPublished()).toEqual({ id: body.id, ...details });
    await send('put', `/service-offerings/${body.id}`, administratorCookie, {
      ...details,
      priceInCents: null,
    }).expect(204);
    expect((await findPublished()).priceInCents).toBeNull();
    for (const wrongChange of [
      { priceInCents: 0 },
      { priceInCents: 10.5 },
      { priceInCents: undefined },
      { durationInMinutes: 50 },
      { title: ' ' },
    ]) {
      await send('post', '/service-offerings', administratorCookie, {
        ...details,
        ...wrongChange,
      }).expect(400);
    }
    await send(
      'delete',
      `/service-offerings/${body.id}`,
      administratorCookie,
    ).expect(204);
    await send(
      'delete',
      `/service-offerings/${body.id}`,
      administratorCookie,
    ).expect(404);
    expect(await findPublished()).toBeUndefined();
    expect(
      (await dataSource.getRepository(ServiceOffering).delete({ id: body.id }))
        .affected,
    ).toBe(1);
  });

  it('manages the case file types: distinct names, reusable once removed', async () => {
    const details = {
      name: testName,
      steps: [
        { title: 'Accueil', expectedDocuments: ['Passeport'] },
        { title: 'Bilan', expectedDocuments: [] },
      ],
    };
    const create = (changes = {}) =>
      send('post', '/case-file-types', administratorCookie, {
        ...details,
        ...changes,
      });
    const first = await create().expect(201);
    await create({ name: testName.toUpperCase() }).expect(409);
    await create({ steps: [] }).expect(400);
    await create({
      steps: [details.steps[0], { title: 'accueil', expectedDocuments: [] }],
    }).expect(400);
    await create({
      steps: [
        { title: 'Accueil', expectedDocuments: ['Passeport', 'passeport'] },
      ],
    }).expect(400);
    await send(
      'put',
      `/case-file-types/${first.body.id}`,
      administratorCookie,
      { ...details, steps: details.steps.slice(1) },
    ).expect(204);
    const { body } = await send('get', '/case-file-types', agentCookie).expect(
      200,
    );
    expect(body).toContainEqual({
      id: first.body.id,
      name: testName,
      steps: details.steps.slice(1),
    });
    await send(
      'delete',
      `/case-file-types/${first.body.id}`,
      administratorCookie,
    ).expect(204);
    const second = await create().expect(201);
    await dataSource
      .getRepository(CaseFileType)
      .delete({ id: In([first.body.id, second.body.id]) });
  });

  it('sends the invitation with the text written by the administrator', async () => {
    const template = {
      subject: 'Bienvenue chez {agence}',
      body: 'Bonjour {pre\u0301nom}, votre lien : {lien} ({téléphone})',
    };
    await send(
      'put',
      '/message-templates/invitation',
      administratorCookie,
      template,
    ).expect(204);
    const email = createEmail();
    await send('post', '/beneficiaries', agentCookie, {
      firstName: 'Samba',
      lastName: 'Réglage',
      email,
      phoneNumber: '0612345678',
      sendInvitation: true,
    }).expect(201);
    const message = mailbox.assertSent({ to: email });
    expect(message.subject).toBe('Bienvenue chez RADIMF');
    expect(message.text).toMatch(
      /^Bonjour Samba, votre lien : http\S+jeton=\S+ \(06 58 00 79 28\)$/,
    );

    const { body } = await send(
      'get',
      '/message-templates',
      administratorCookie,
    ).expect(200);
    expect(body).toHaveLength(11);
    const invitation = body.find(
      ({ key }: MessageTemplate) => key === 'invitation',
    );
    expect(invitation).toMatchObject({
      subject: template.subject,
      defaultSubject: 'Créez votre espace {agence}',
    });
    expect(invitation.updatedAt).not.toBeNull();
  });

  it.each([
    ['a missing link', { subject: 'Bonjour', body: 'Sans lien' }],
    ['an unknown variable', { subject: 'Bonjour', body: '{lien} {adresse}' }],
    [
      'a variable of another message',
      { subject: 'Bonjour', body: '{lien} {motif}' },
    ],
    [
      'a subject on two lines',
      { subject: 'Bonjour\nBcc: x@example.org', body: '{lien}' },
    ],
    ['an empty body', { subject: 'Bonjour', body: ' ' }],
  ])('refuses a message with %s', async (_description, template) => {
    await send(
      'put',
      '/message-templates/invitation',
      administratorCookie,
      template,
    ).expect(400);
  });

  it('answers 404 for an unknown message', () =>
    send('put', '/message-templates/unknown', administratorCookie, {})
      .expect(404)
      .then(() => undefined));
});
