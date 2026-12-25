import { randomUUID } from 'node:crypto';
import { readdir, rm } from 'node:fs/promises';
import type { InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource, In, Like } from 'typeorm';
import { ActivityLogEntry } from '../src/activity-log/activity-log-entry.entity.js';
import { Announcement } from '../src/announcements/announcement.entity.js';
import {
  Appointment,
  AppointmentStatus,
} from '../src/appointments/appointment.entity.js';
import { WorkWeek } from '../src/availability/work-week.entity.js';
import { addDays, getParisToday } from '../src/date-time/paris-time.js';
import {
  SurveyInvitation,
  SurveyResponse,
} from '../src/satisfaction/survey.entity.js';
import { ScheduledTasksService } from '../src/scheduled-tasks/scheduled-tasks.service.js';
import { ServiceOffering } from '../src/service-offerings/service-offering.entity.js';
import { Setting } from '../src/settings/setting.entity.js';
import { Testimonial } from '../src/testimonials/testimonial.entity.js';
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

const PNG = Buffer.from('89504e470d0a1a0a00', 'hex');
const DOCUMENTS_DIRECTORY = process.env.DOCUMENTS_DIRECTORY!;
const ANSWERS = { rating: 5, help: 'Oui' };

describe('Satisfaction, testimonials and announcements', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let people: Awaited<ReturnType<typeof createTestPeople>>;
  let send: Awaited<ReturnType<typeof createTestPeople>>['send'];
  let administrator: Person;
  let agent: Person;
  let beneficiary: Person;
  let serviceOfferingId: string;
  let initialSettings: Setting[];
  const label = `Prestation ${randomUUID().slice(0, 8)}`;
  const yesterday = addDays(getParisToday(), -1);

  const runTasks = () =>
    app
      .get(ScheduledTasksService, { strict: false })
      .runDueTasks(new Date('2027-01-05T09:00:00Z'));
  const addAppointment = (changes: Partial<Appointment> = {}) =>
    dataSource.getRepository(Appointment).insert({
      beneficiaryId: beneficiary.id,
      agentId: agent.id,
      serviceOfferingId,
      day: yesterday,
      startTime: '09:00',
      endTime: '09:30',
      status: AppointmentStatus.Completed,
      ...changes,
    });
  const readSurveys = async (person = beneficiary) =>
    (await send('get', '/my-surveys', person).expect(200)).body.surveys;
  const findToken = (email: string): string =>
    /\/avis\/([\w-]+)/.exec(mailbox.assertSent({ to: email }).text ?? '')![1];
  const addTestimonial = async (text: string): Promise<string> =>
    (
      await send('post', '/testimonials', administrator, {
        text,
        isConsentGiven: true,
      }).expect(201)
    ).body.id;
  const findPublicTestimonial = async (id: string) =>
    (await send('get', '/public-testimonials').expect(200)).body.find(
      (found: { id: string }) => found.id === id,
    );

  beforeAll(async () => {
    ({ app, mailbox } = await createTestApplication());
    dataSource = app.get(DataSource);
    people = await createTestPeople(app);
    ({ send } = people);
    initialSettings = await dataSource.getRepository(Setting).find();
    administrator = await people.createStaffMember(
      UserRole.Administrator,
      'Mariam',
    );
    ({ id: serviceOfferingId } = await dataSource
      .getRepository(ServiceOffering)
      .save({
        title: label,
        durationInMinutes: 30,
        priceInCents: null,
        isBookableOnline: false,
      }));
  });
  beforeEach(async () => {
    await dataSource.getRepository(Setting).deleteAll();
    agent = await people.createStaffMember(UserRole.Agent, 'Aïcha');
    beneficiary = await people.createBeneficiary();
    mailbox.clear();
  });
  afterAll(async () => {
    await dataSource.getRepository(Setting).deleteAll();
    await dataSource.getRepository(Setting).insert(initialSettings);
    await dataSource
      .getRepository(SurveyResponse)
      .delete({ label: In([label, people.lastName, 'Accompagnement RADIMF']) });
    await dataSource
      .getRepository(Testimonial)
      .delete({ originalText: Like(`%${people.lastName}%`) });
    await dataSource
      .getRepository(Announcement)
      .delete({ text: Like(`%${people.lastName}%`) });
    await dataSource
      .getRepository(SurveyInvitation)
      .delete({ label: people.lastName });
    await dataSource
      .getRepository(ActivityLogEntry)
      .delete({ subject: Like(`%${people.lastName}%`) });
    await deleteTestAccounts(dataSource, await people.findAccounts());
    await dataSource
      .getRepository(ServiceOffering)
      .delete({ id: serviceOfferingId });
    await rm(DOCUMENTS_DIRECTORY, { recursive: true, force: true });
    await app.close();
  });

  it('sends the survey once, from the day after a completed appointment', async () => {
    await addAppointment();
    await addAppointment({
      startTime: '10:00',
      endTime: '10:30',
      status: AppointmentStatus.Absent,
    });
    await addAppointment({ day: getParisToday() });
    await addAppointment({ day: addDays(yesterday, -30) });
    await runTasks();
    await runTasks();
    expect(mailbox.filter({ to: beneficiary.email })).toHaveLength(1);
    expect(await readSurveys()).toEqual([
      expect.objectContaining({
        label,
        day: yesterday,
        agentName: `Aïcha ${people.lastName}`,
      }),
    ]);
  });

  it('respects the switches and an empty survey', async () => {
    await addAppointment();
    await send('put', '/settings/survey-sending', administrator, {
      isSentAfterAppointment: false,
      isSentAfterWorkshop: true,
    }).expect(200);
    await runTasks();
    await dataSource.getRepository(Setting).deleteAll();
    await send('put', '/settings/survey-questions', administrator, {
      questions: [],
    }).expect(200);
    await runTasks();
    expect(await readSurveys()).toEqual([]);
    await send('post', '/survey-invitations', administrator, {
      beneficiaryId: beneficiary.id,
    }).expect(409);
  });

  it('answers once by the link, without any trace of the person', async () => {
    await addAppointment();
    await runTasks();
    const token = findToken(beneficiary.email);
    const { body } = await send('post', '/survey-links/check', undefined, {
      token,
    }).expect(200);
    expect(body.survey.label).toBe(label);
    expect(body.questions).toHaveLength(4);
    await send('post', '/survey-links/answer', undefined, {
      token,
      answers: { rating: 5 },
    }).expect(400);
    const answers = await Promise.all(
      [1, 2].map(() =>
        send('post', '/survey-links/answer', undefined, {
          token,
          answers: ANSWERS,
        }),
      ),
    );
    expect(
      answers
        .map(({ status }) => status)
        .sort((first, second) => first - second),
    ).toEqual([204, 404]);
    await send('post', '/survey-links/check', undefined, { token }).expect(404);
    expect(await readSurveys()).toEqual([]);
    const responses = await dataSource
      .getRepository(SurveyResponse)
      .findBy({ label });
    expect(responses).toHaveLength(1);
    expect(JSON.stringify(responses)).not.toContain(beneficiary.id);
    expect(Object.keys(responses[0]).sort()).toEqual([
      'agentName',
      'answeredOn',
      'answers',
      'id',
      'label',
      'subject',
    ]);
    // Répondre ne laisse aucune ligne au journal : elle trahirait l'auteur.
    expect(
      await dataSource
        .getRepository(ActivityLogEntry)
        .countBy({ authorAccountId: beneficiary.id, action: Like('%avis%') }),
    ).toBe(0);
  });

  it('lets a person answer their own surveys only, and propose a testimonial', async () => {
    await send('post', '/survey-invitations', agent, {
      beneficiaryId: beneficiary.id,
    }).expect(403);
    await send('post', '/survey-invitations', administrator, {
      beneficiaryId: beneficiary.id,
    }).expect(200);
    const [{ id }] = await readSurveys();
    const stranger = await people.createBeneficiary();
    const path = `/my-surveys/${id}/answer`;
    await send('post', path, stranger, { answers: ANSWERS }).expect(404);
    await send('post', path, beneficiary, {
      answers: ANSWERS,
      isPublicationAccepted: true,
    }).expect(400);
    const comment = `Merci ${people.lastName}`;
    await send('post', path, beneficiary, {
      answers: { ...ANSWERS, comment },
      isPublicationAccepted: true,
      signature: 'Aminata',
    }).expect(204);
    const testimonial = await dataSource
      .getRepository(Testimonial)
      .findOneByOrFail({ originalText: comment });
    expect(testimonial).toMatchObject({
      isVisible: false,
      source: 'survey',
      signature: 'Aminata',
    });
    expect(await findPublicTestimonial(testimonial.id)).toBeUndefined();
  });

  it('sends the survey of a workshop to the people who came', async () => {
    const session = await dataSource.getRepository(WorkshopSession).save({
      title: people.lastName,
      description: '',
      day: yesterday,
      startTime: '14:00',
      endTime: '16:00',
      location: 'Agence',
      capacity: 5,
      facilitatorId: agent.id,
    });
    const createRegistration = (attendance: WorkshopAttendance | null) => ({
      sessionId: session.id,
      firstName: 'Awa',
      lastName: people.lastName,
      email: people.createEmail(),
      specialNeeds: '',
      isAddedByAgency: false,
      isReminderPending: false,
      attendance,
    });
    const [present, absent, unknown] = [
      WorkshopAttendance.Present,
      WorkshopAttendance.Absent,
      null,
    ].map(createRegistration);
    await dataSource
      .getRepository(WorkshopRegistration)
      .insert([present, absent, unknown]);
    const target = { workshopSessionId: session.id };
    const findWorkshop = async () =>
      (
        await send(
          'get',
          '/survey-invitations/workshops',
          administrator,
        ).expect(200)
      ).body.find(({ id }: { id: string }) => id === session.id);
    await send('get', '/survey-invitations/workshops', agent).expect(403);
    expect(await findWorkshop()).toEqual({
      id: session.id,
      title: people.lastName,
      day: yesterday,
      recipientCount: 1,
    });
    const { body } = await send(
      'post',
      '/survey-invitations',
      administrator,
      target,
    ).expect(200);
    expect(body).toEqual({ recipientCount: 1 });
    expect(await findWorkshop()).toBeUndefined();
    // Déjà envoyé : ni un second envoi à la main, ni l'envoi automatique du lendemain.
    await send('post', '/survey-invitations', administrator, target).expect(
      409,
    );
    await runTasks();
    expect(mailbox.mails.length).toBe(1);
    await send('post', '/survey-links/answer', undefined, {
      token: findToken(present.email),
      answers: ANSWERS,
    }).expect(204);
  });

  it('summarizes the answers for the administrator only', async () => {
    const readResults = async () =>
      (
        await send(
          'get',
          '/survey-results?subject=appointment',
          administrator,
        ).expect(200)
      ).body;
    await send('get', '/survey-results', agent).expect(403);
    const before = await readResults();
    await dataSource.getRepository(SurveyResponse).insert([
      {
        subject: 'appointment',
        label,
        answeredOn: yesterday,
        answers: { rating: 1, help: 'Non', comment: 'En retard' },
      },
      // Ancienne réponse, avant que la question ne devienne une note.
      {
        subject: 'appointment',
        label,
        answeredOn: yesterday,
        answers: { rating: 'Bien', help: 'Oui' },
      },
    ] as Partial<SurveyResponse>[]);
    const after = await readResults();
    expect(after.responseCount).toBe(before.responseCount + 2);
    expect(after.lowRatingCount).toBe(before.lowRatingCount + 1);
    expect(after.questions[0].answerCount).toBe(
      before.questions[0].answerCount + 1,
    );
    const readComments = async (ratingLevel: string) =>
      (
        await send(
          'get',
          `/survey-comments?subject=appointment&pageSize=100&ratingLevel=${ratingLevel}`,
          administrator,
        ).expect(200)
      ).body.comments.filter(
        (comment: { label: string }) => comment.label === label,
      );
    expect(await readComments('low')).toEqual([
      expect.objectContaining({ comment: 'En retard', rating: 1 }),
    ]);
    expect(await readComments('good')).toEqual([]);
    // Sans filtre : rendez-vous et ateliers ensemble.
    const all = await send('get', '/survey-results', administrator).expect(200);
    expect(all.body.responseCount).toBeGreaterThanOrEqual(after.responseCount);
    const { body } = await send(
      'get',
      '/survey-comments?pageSize=100',
      administrator,
    ).expect(200);
    expect(body.comments).toContainEqual(
      expect.objectContaining({ label, comment: 'En retard' }),
    );
  });

  it('publishes a testimonial only when the administrator decides', async () => {
    const text = `Tres utile ${people.lastName}`;
    await send('post', '/testimonials', administrator, { text }).expect(400);
    await send('get', '/testimonials', agent).expect(403);
    const id = await addTestimonial(text);
    await send('put', `/testimonials/${id}`, administrator, {
      text: `Très utile ${people.lastName}`,
    }).expect(204);
    expect(await findPublicTestimonial(id)).toBeUndefined();
    const all = await send('get', '/testimonials', administrator).expect(200);
    expect(all.body.testimonials).toContainEqual(
      expect.objectContaining({ id, isVisible: false }),
    );
    await send('put', `/testimonials/${id}/visibility`, administrator, {
      isVisible: true,
    }).expect(204);
    const published = await findPublicTestimonial(id);
    expect(published).toMatchObject({
      text: `Très utile ${people.lastName}`,
      hasPhoto: false,
    });
    expect(published).not.toHaveProperty('originalText');
    const { body } = await send(
      'get',
      '/testimonials?isVisible=true&pageSize=100',
      administrator,
    ).expect(200);
    expect(
      body.testimonials.find((found: { id: string }) => found.id === id)
        .originalText,
    ).toBe(text);
    await send('delete', `/testimonials/${id}`, administrator).expect(204);
    expect(await findPublicTestimonial(id)).toBeUndefined();
  });

  it('shows a photo only with consent and while the testimonial is visible', async () => {
    const id = await addTestimonial(`Photo ${people.lastName}`);
    const sendPhoto = (content: Buffer, isConsentGiven: string) =>
      request(app.getHttpServer())
        .put(`/testimonials/${id}/photo`)
        .set('Cookie', administrator.cookie)
        .field('isConsentGiven', isConsentGiven)
        .attach('file', content, 'photo.png');
    await sendPhoto(PNG, 'false').expect(400);
    await sendPhoto(Buffer.from('%PDF-1.7'), 'true').expect(415);
    await sendPhoto(PNG, 'true').expect(204);
    await sendPhoto(PNG, 'true').expect(204);
    expect(await readdir(DOCUMENTS_DIRECTORY)).toHaveLength(1);
    const publicPath = `/public-testimonials/${id}/photo`;
    await send('get', publicPath).expect(404);
    await send('get', `/testimonials/${id}/photo`, administrator).expect(200);
    await send('put', `/testimonials/${id}/visibility`, administrator, {
      isVisible: true,
    }).expect(204);
    await send('get', publicPath)
      .expect(200)
      .expect('Content-Type', 'image/png');
    await send('delete', `/testimonials/${id}/photo`, administrator).expect(
      204,
    );
    await send('get', publicPath).expect(404);
    expect(await readdir(DOCUMENTS_DIRECTORY)).toHaveLength(0);
  });

  it('shows each announcement to its audience, during its days', async () => {
    const today = getParisToday();
    const createAnnouncement = (name: string, changes = {}) => ({
      text: `${name} ${people.lastName}`,
      level: 'information',
      audience: 'everyone',
      firstDay: today,
      lastDay: today,
      ...changes,
    });
    for (const announcement of [
      createAnnouncement('Tous'),
      createAnnouncement('Important', {
        level: 'important',
        linkPath: '/ateliers',
        linkLabel: 'Voir',
      }),
      createAnnouncement('Bénéficiaires', { audience: 'beneficiaries' }),
      createAnnouncement('Personnel', { audience: 'staff' }),
      createAnnouncement('Demain', {
        firstDay: addDays(today, 1),
        lastDay: addDays(today, 1),
      }),
      createAnnouncement('Hier', { firstDay: yesterday, lastDay: yesterday }),
    ])
      await send('post', '/announcements', administrator, announcement).expect(
        201,
      );
    const readNames = async (
      path: string,
      person?: Person,
    ): Promise<string[]> =>
      (await send('get', path, person).expect(200)).body
        .filter(({ text }: { text: string }) => text.endsWith(people.lastName))
        .map(({ text }: { text: string }) => text.split(' ')[0]);
    expect(await readNames('/public-announcements')).toEqual([
      'Important',
      'Tous',
    ]);
    expect((await readNames('/my-announcements', beneficiary)).sort()).toEqual([
      'Bénéficiaires',
      'Important',
      'Tous',
    ]);
    expect((await readNames('/my-announcements', agent)).sort()).toEqual([
      'Important',
      'Personnel',
      'Tous',
    ]);
    await send('get', '/my-announcements').expect(401);
    await send(
      'post',
      '/announcements',
      agent,
      createAnnouncement('Agent'),
    ).expect(403);
    for (const changes of [
      { linkPath: 'https://example.org', linkLabel: 'Voir' },
      { linkPath: '//example.org', linkLabel: 'Voir' },
      { linkPath: '/ateliers' },
      { firstDay: today, lastDay: yesterday },
      { level: 'urgent' },
    ])
      await send(
        'post',
        '/announcements',
        administrator,
        createAnnouncement('Refusée', changes),
      ).expect(400);
    const { body } = await send(
      'get',
      '/announcements?pageSize=100',
      administrator,
    ).expect(200);
    const { id } = body.announcements.find(({ text }: { text: string }) =>
      text.startsWith('Tous'),
    );
    await send(
      'put',
      `/announcements/${id}`,
      administrator,
      createAnnouncement('Modifiée'),
    ).expect(204);
    await send('delete', `/announcements/${id}`, administrator).expect(204);
    await send('delete', `/announcements/${id}`, administrator).expect(404);
  });

  it('warns the agents whose week goes beyond the new opening hours', async () => {
    const createWeek = (startTime: string, endTime: string) =>
      Array.from({ length: 7 }, () => ({
        isOpen: true,
        periods: [{ startTime, endTime }],
      }));
    const colleague = await people.createStaffMember(UserRole.Agent, 'Karim');
    await dataSource.getRepository(WorkWeek).insert([
      { agentId: agent.id, days: createWeek('09:00', '17:00') },
      { agentId: colleague.id, days: createWeek('10:00', '12:00') },
    ]);
    const openingHours = { days: createWeek('09:30', '17:00') };
    await send(
      'put',
      '/settings/opening-hours',
      administrator,
      openingHours,
    ).expect(200);
    await send(
      'put',
      '/settings/opening-hours',
      administrator,
      openingHours,
    ).expect(200);
    const countAlerts = async (person: Person) =>
      (await send('get', '/my-notifications', person).expect(200)).body
        .totalCount;
    expect(await countAlerts(agent)).toBe(1);
    expect(await countAlerts(colleague)).toBe(0);
  });
});
