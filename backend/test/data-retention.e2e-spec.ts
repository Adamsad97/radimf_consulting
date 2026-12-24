import { randomUUID } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MailSmtpError, type InMemoryMailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DataSource, In, Like } from 'typeorm';
import {
  ActivityLogEntry,
  ActivityType,
} from '../src/activity-log/activity-log-entry.entity.js';
import {
  Appointment,
  AppointmentStatus,
} from '../src/appointments/appointment.entity.js';
import { CaseFileType } from '../src/case-file-types/case-file-type.entity.js';
import {
  CaseFileEntry,
  CaseFileEntryKind,
} from '../src/case-files/case-file-contents.entity.js';
import {
  CaseFileDocument,
  DocumentChannel,
} from '../src/case-files/case-file-document.entity.js';
import { CaseFile } from '../src/case-files/case-file.entity.js';
import {
  Conversation,
  ConversationMessage,
} from '../src/conversations/conversation.entity.js';
import { DataRetentionService } from '../src/data-retention/data-retention.service.js';
import {
  addDays,
  addMonths,
  getParisToday,
} from '../src/date-time/paris-time.js';
import { EmailStatus, SentEmail } from '../src/emails/sent-email.entity.js';
import {
  Notification,
  NotificationKind,
} from '../src/notifications/notification.entity.js';
import { ServiceOffering } from '../src/service-offerings/service-offering.entity.js';
import { Setting } from '../src/settings/setting.entity.js';
import {
  UserAccount,
  UserRole,
} from '../src/user-accounts/user-account.entity.js';
import {
  WorkshopRegistration,
  WorkshopSession,
} from '../src/workshops/workshop.entity.js';
import {
  createTestApplication,
  deleteTestAccounts,
} from './create-test-application.js';
import { createTestPeople, type Person } from './create-test-people.js';

const DOCUMENTS_DIRECTORY = process.env.DOCUMENTS_DIRECTORY!;

describe('Sent emails, statistics and personal data', () => {
  let app: NestExpressApplication;
  let mailbox: InMemoryMailTransport;
  let dataSource: DataSource;
  let people: Awaited<ReturnType<typeof createTestPeople>>;
  let send: Awaited<ReturnType<typeof createTestPeople>>['send'];
  let administrator: Person;
  let agent: Person;
  let beneficiary: Person;
  let caseFileType: CaseFileType;
  let serviceOffering: ServiceOffering;
  let initialSettings: Setting[];
  const beneficiaryIds: string[] = [];
  const today = getParisToday();
  const fullName = () => `Aminata ${people.lastName}`;

  const createBeneficiary = async () => {
    const person = await people.createBeneficiary(agent.id);
    beneficiaryIds.push(person.id);
    return person;
  };
  const findAccount = (id: string) =>
    dataSource.getRepository(UserAccount).findOneByOrFail({ id });
  const setRetention = (retention: object) =>
    send('put', '/settings/data-retention', administrator, {
      closedCaseFilesInMonths: null,
      inactiveAccountsInMonths: null,
      activityLogInMonths: null,
      ...retention,
    }).expect(200);
  const applyRetention = () =>
    app.get(DataRetentionService, { strict: false }).applyRetentionPeriods();
  const monthsAgo = (monthCount: number) =>
    new Date(addMonths(today, -monthCount));

  /** Dossier avec un document, une observation, un compte rendu et un échange ; `closedAt` absent : en cours. */
  async function addCaseFile(
    person: Person,
    closedAt: Date | null,
  ): Promise<CaseFile> {
    const caseFile = await dataSource.getRepository(CaseFile).save({
      reference: `T-${randomUUID().slice(0, 8)}`,
      caseFileTypeId: caseFileType.id,
      title: caseFileType.name,
      beneficiaryId: person.id,
      agentId: agent.id,
      closedAt,
    });
    const storageKey = randomUUID();
    await mkdir(DOCUMENTS_DIRECTORY, { recursive: true });
    await writeFile(join(DOCUMENTS_DIRECTORY, storageKey), 'contenu');
    await dataSource.getRepository(CaseFileDocument).insert({
      caseFileId: caseFile.id,
      name: 'passeport.pdf',
      mediaType: 'application/pdf',
      sizeInBytes: 7,
      storageKey,
      channel: DocumentChannel.Online,
    });
    await dataSource.getRepository(CaseFileEntry).insert([
      {
        caseFileId: caseFile.id,
        kind: CaseFileEntryKind.InternalNote,
        text: 'Observation privée',
        authorId: agent.id,
      },
      {
        caseFileId: caseFile.id,
        kind: CaseFileEntryKind.Report,
        title: 'Bilan',
        text: 'Tout va bien',
        authorId: agent.id,
      },
    ]);
    const conversation = await dataSource.getRepository(Conversation).save({
      beneficiaryId: person.id,
      caseFileId: caseFile.id,
      subject: 'Ma demande',
      lastMessageAt: closedAt ?? new Date(),
    });
    await dataSource.getRepository(ConversationMessage).insert({
      conversationId: conversation.id,
      authorId: person.id,
      isFromStaff: false,
      text: 'Bonjour',
    });
    return caseFile;
  }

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
    agent = await people.createStaffMember(UserRole.Agent, 'Aïcha');
    caseFileType = await dataSource
      .getRepository(CaseFileType)
      .save({ name: `Type ${people.lastName}`, steps: [] });
    serviceOffering = await dataSource.getRepository(ServiceOffering).save({
      title: people.lastName,
      durationInMinutes: 30,
      priceInCents: null,
      isBookableOnline: false,
    });
  });
  beforeEach(async () => {
    await dataSource.getRepository(Setting).deleteAll();
    beneficiary = await createBeneficiary();
    mailbox.clear();
  });
  afterAll(async () => {
    await dataSource.getRepository(Setting).deleteAll();
    await dataSource.getRepository(Setting).insert(initialSettings);
    // Une fiche anonymisée a perdu son nom de test : on la retrouve par son identifiant.
    await deleteTestAccounts(dataSource, [
      ...(await people.findAccounts()),
      ...(await dataSource
        .getRepository(UserAccount)
        .findBy({ id: In(beneficiaryIds) })),
    ]);
    await dataSource
      .getRepository(CaseFileType)
      .delete({ id: caseFileType.id });
    await dataSource
      .getRepository(ServiceOffering)
      .delete({ id: serviceOffering.id });
    await rm(DOCUMENTS_DIRECTORY, { recursive: true, force: true });
    await app.close();
  });

  describe('Sent emails', () => {
    const findSentEmails = async (search: string, status = '') =>
      (
        await send(
          'get',
          `/sent-emails?search=${encodeURIComponent(search)}&status=${status}`,
          administrator,
        ).expect(200)
      ).body;
    const notify = (person: Person) =>
      send('post', '/notifications', agent, {
        beneficiaryId: person.id,
        text: 'Apportez votre avis',
        isEmailed: true,
      });
    const failOnce = () =>
      mailbox.failNext(
        new MailSmtpError('RCPT TO', {
          code: 550,
          enhancedCode: '5.1.1',
          text: 'unknown user',
        }),
      );

    it('is for the administrator only', async () => {
      await send('get', '/sent-emails', agent).expect(403);
      await send('get', '/sent-emails').expect(401);
      await send(
        'post',
        `/sent-emails/${randomUUID()}/resend`,
        administrator,
        {},
      ).expect(404);
    });

    it('follows a failed email, corrects the address and sends it again', async () => {
      failOnce();
      await notify(beneficiary).expect((response) =>
        expect(response.status).toBeLessThan(300),
      );
      const { sentEmails, countsByStatus } = await findSentEmails(
        beneficiary.email,
      );
      expect(countsByStatus).toEqual({ pending: 0, sent: 0, failed: 1 });
      expect(sentEmails[0]).toMatchObject({
        recipientName: fullName(),
        status: 'failed',
        failureReason: 'unknown_address',
        canBeResent: true,
      });
      expect(JSON.stringify(sentEmails)).not.toContain(beneficiary.email);
      const path = `/sent-emails/${sentEmails[0].id}/resend`;
      await send('post', path, administrator, {
        correctedAddress: 'pas une adresse',
      }).expect(400);
      const correctedAddress = people.createEmail();
      const { body } = await send('post', path, administrator, {
        correctedAddress,
      }).expect(200);
      expect(body).toEqual({ isSent: true });
      expect(mailbox.assertSent({ to: correctedAddress }).text).toContain(
        'Apportez votre avis',
      );
      expect((await findAccount(beneficiary.id)).email).toBe(correctedAddress);
      const [sentEmail] = (await findSentEmails(correctedAddress, 'sent'))
        .sentEmails;
      expect(sentEmail).toMatchObject({
        attemptCount: 2,
        failureReason: null,
        canBeResent: false,
      });
      await send('post', path, administrator, {}).expect(409);
    });

    it('sends only once when asked twice at the same moment', async () => {
      failOnce();
      await notify(beneficiary);
      const { sentEmails } = await findSentEmails(beneficiary.email);
      const responses = await Promise.all(
        [1, 2, 3].map(() =>
          send(
            'post',
            `/sent-emails/${sentEmails[0].id}/resend`,
            administrator,
            {},
          ),
        ),
      );
      expect(responses.filter(({ status }) => status === 200)).toHaveLength(1);
      expect(mailbox.filter({ to: beneficiary.email })).toHaveLength(1);
    });

    it('never keeps a code or a personal link', async () => {
      await send('post', '/authentication/forgot-password', undefined, {
        audience: 'beneficiary',
        identifier: beneficiary.email,
      });
      // La demande est traitée après la réponse.
      const sentEmail = await vi.waitFor(() =>
        dataSource.getRepository(SentEmail).findOneByOrFail({
          recipientId: beneficiary.id,
          status: EmailStatus.Sent,
        }),
      );
      const [, token] = /jeton=([\w-]+)/.exec(
        mailbox.assertSent({ to: beneficiary.email }).text ?? '',
      )!;
      expect(sentEmail).toMatchObject({
        type: 'password-reset',
        hasHiddenSecret: true,
        status: 'sent',
      });
      expect(JSON.stringify(sentEmail)).not.toContain(token);
      await dataSource
        .getRepository(SentEmail)
        .update({ id: sentEmail.id }, { status: EmailStatus.Failed });
      await send(
        'post',
        `/sent-emails/${sentEmail.id}/resend`,
        administrator,
        {},
      ).expect(409);
    });
  });

  describe('Statistics', () => {
    const readActivity = async (period = 'month') =>
      (
        await send(
          'get',
          `/statistics/activity?period=${period}`,
          administrator,
        ).expect(200)
      ).body;
    const readOverview = async () =>
      (await send('get', '/statistics/overview', administrator).expect(200))
        .body;

    it('is for the administrator only, on a known period', async () => {
      await send('get', '/statistics/activity?period=month', agent).expect(403);
      await send('get', '/statistics/overview', beneficiary).expect(403);
      await send(
        'get',
        '/statistics/activity?period=week',
        administrator,
      ).expect(400);
      for (const period of ['quarter', 'year']) await readActivity(period);
    });

    it('counts the activity of the period', async () => {
      const before = await readActivity();
      const overviewBefore = await readOverview();
      const createAppointment = (
        startTime: string,
        endTime: string,
        status: AppointmentStatus,
        day = today,
      ) => ({
        beneficiaryId: beneficiary.id,
        agentId: agent.id,
        serviceOfferingId: serviceOffering.id,
        day,
        startTime,
        endTime,
        status,
      });
      await dataSource
        .getRepository(Appointment)
        .insert([
          createAppointment('09:00', '09:30', AppointmentStatus.Completed),
          createAppointment('10:00', '10:30', AppointmentStatus.Absent),
          createAppointment('11:00', '11:30', AppointmentStatus.Cancelled),
          createAppointment(
            '09:00',
            '09:30',
            AppointmentStatus.Completed,
            addMonths(today, -14),
          ),
        ]);
      const caseFile = await addCaseFile(beneficiary, null);
      const { id: conversationId } = await dataSource
        .getRepository(Conversation)
        .findOneByOrFail({ caseFileId: caseFile.id });
      const sentAt = new Date();
      const inHours = (hourCount: number) =>
        new Date(sentAt.getTime() + hourCount * 3_600_000);
      await dataSource
        .getRepository(ConversationMessage)
        .delete({ conversationId });
      // Relance de la personne une heure avant la réponse : l'attente compte depuis le premier message.
      await dataSource.getRepository(ConversationMessage).insert([
        {
          conversationId,
          authorId: beneficiary.id,
          isFromStaff: false,
          text: 'Question',
          sentAt,
        },
        {
          conversationId,
          authorId: beneficiary.id,
          isFromStaff: false,
          text: 'Relance',
          sentAt: inHours(3),
        },
        {
          conversationId,
          authorId: agent.id,
          isFromStaff: true,
          text: 'Réponse',
          sentAt: inHours(4),
        },
      ]);
      const after = await readActivity();
      expect(after.completedAppointmentCount).toBe(
        before.completedAppointmentCount + 1,
      );
      expect(after.absentAppointmentCount).toBe(
        before.absentAppointmentCount + 1,
      );
      expect(after.openedCaseFileCount).toBe(before.openedCaseFileCount + 1);
      expect(after.receivedMessageCount).toBe(before.receivedMessageCount + 2);
      if (before.averageResponseTimeInHours === null)
        expect(after.averageResponseTimeInHours).toBeCloseTo(4, 3);
      expect(after.openCaseFilesByType).toContainEqual({
        title: caseFileType.name,
        count: 1,
      });
      expect(
        after.agents.find(({ id }: { id: string }) => id === agent.id),
      ).toMatchObject({
        completedAppointmentCount: 1,
        openCaseFileCount: 1,
      });
      const overview = await readOverview();
      expect(overview.weeklyAppointments).toHaveLength(8);
      expect(overview.weeklyAppointments[7].count).toBe(
        overviewBefore.weeklyAppointments[7].count + 2,
      );
      expect(JSON.stringify([after, overview])).not.toContain('Aminata');
    });

    it('points out a deactivated agent who still follows people', async () => {
      const formerAgent = await people.createStaffMember(
        UserRole.Agent,
        'Karim',
      );
      await people.createBeneficiary(formerAgent.id);
      await dataSource.query(
        `UPDATE user_accounts SET status = 'deactivated' WHERE id = $1`,
        [formerAgent.id],
      );
      const { deactivatedAgentsStillInCharge } = await readOverview();
      expect(deactivatedAgentsStillInCharge).toContainEqual(
        expect.objectContaining({
          id: formerAgent.id,
          beneficiaryCount: 1,
          openCaseFileCount: 0,
        }),
      );
    });
  });

  describe('Personal data', () => {
    it('gives the person their data, without the internal notes', async () => {
      await addCaseFile(beneficiary, null);
      const path = `/beneficiaries/${beneficiary.id}/personal-data`;
      await send('get', path, agent).expect(403);
      const response = await send('get', path, administrator).expect(200);
      expect(response.get('Cache-Control')).toContain('no-store');
      expect(response.body.Coordonnées['E-mail']).toBe(beneficiary.email);
      expect(response.body.Dossiers[0]).toMatchObject({
        Documents: [{ Fichier: 'passeport.pdf' }],
        'Comptes rendus': [{ Titre: 'Bilan', Texte: 'Tout va bien' }],
        "Nombre d'observations internes": 1,
      });
      expect(response.body.Messages[0].Texte).toBe('Bonjour');
      expect(response.text).not.toContain('Observation privée');
      expect(
        await dataSource.getRepository(ActivityLogEntry).existsBy({
          authorAccountId: administrator.id,
          action: Like('%exportées (RGPD)'),
        }),
      ).toBe(true);
    });

    it('refuses to erase a person with something in progress', async () => {
      const path = `/beneficiaries/${beneficiary.id}/anonymize`;
      await send('post', path, agent).expect(403);
      const caseFile = await addCaseFile(beneficiary, null);
      await send('post', path, administrator).expect(409);
      await dataSource
        .getRepository(CaseFile)
        .update({ id: caseFile.id }, { closedAt: new Date() });
      await dataSource.getRepository(Appointment).insert({
        beneficiaryId: beneficiary.id,
        agentId: agent.id,
        serviceOfferingId: serviceOffering.id,
        day: addDays(today, 5),
        startTime: '15:00',
        endTime: '15:30',
      });
      await send('post', path, administrator).expect(409);
      expect((await findAccount(beneficiary.id)).firstName).toBe('Aminata');
    });

    it('erases everything that identifies the person, and nothing about the others', async () => {
      // Seul à porter ce nom : le journal peut être nettoyé sans toucher à une autre personne.
      const firstName = 'Jean-Noël (Jo)';
      await dataSource
        .getRepository(UserAccount)
        .update({ id: beneficiary.id }, { firstName });
      const name = `${firstName} ${people.lastName}`;
      const caseFile = await addCaseFile(beneficiary, new Date());
      const session = await dataSource.getRepository(WorkshopSession).save({
        title: people.lastName,
        description: '',
        day: addDays(today, -3),
        startTime: '14:00',
        endTime: '16:00',
        location: 'Agence',
        capacity: 5,
        facilitatorId: agent.id,
      });
      await dataSource.getRepository(WorkshopRegistration).insert({
        sessionId: session.id,
        firstName,
        lastName: people.lastName,
        email: beneficiary.email,
        phoneNumber: '0612345678',
        specialNeeds: 'Fauteuil roulant',
        isAddedByAgency: false,
        isReminderPending: false,
      });
      const activity = {
        type: ActivityType.CaseFile,
        authorAccountId: agent.id,
        authorName: 'Agent',
      };
      await dataSource.getRepository(ActivityLogEntry).insert([
        {
          ...activity,
          action: `${name} associé(e) au dossier`,
          subject: `${caseFile.reference} · ${name}`,
        },
        { ...activity, action: 'Autre personne', subject: `${name}ette` },
      ]);
      await dataSource.getRepository(Notification).insert([
        {
          recipientId: agent.id,
          kind: NotificationKind.Message,
          text: `Nouveau message de ${name}`,
          path: '/',
        },
        {
          recipientId: agent.id,
          kind: NotificationKind.Message,
          text: `Nouveau message de ${name}ette`,
          path: '/',
        },
      ]);
      const fileCount = (await readdir(DOCUMENTS_DIRECTORY)).length;

      await send(
        'post',
        `/beneficiaries/${beneficiary.id}/anonymize`,
        administrator,
      ).expect(204);

      expect(await findAccount(beneficiary.id)).toMatchObject({
        firstName: 'Bénéficiaire',
        lastName: 'anonymisé',
        email: null,
        phoneNumber: null,
        referentAgentId: null,
      });
      expect(await readdir(DOCUMENTS_DIRECTORY)).toHaveLength(fileCount - 1);
      const registration = await dataSource
        .getRepository(WorkshopRegistration)
        .findOneByOrFail({ sessionId: session.id });
      expect(registration).toMatchObject({
        firstName: 'Bénéficiaire',
        phoneNumber: null,
        specialNeeds: '',
      });
      const activities = await dataSource
        .getRepository(ActivityLogEntry)
        .findBy({ authorAccountId: agent.id });
      expect(activities.map(({ subject }) => subject)).toEqual(
        expect.arrayContaining([
          `${caseFile.reference} · Bénéficiaire anonymisé`,
          `${name}ette`,
        ]),
      );
      const notifications = await dataSource
        .getRepository(Notification)
        .findBy({ recipientId: agent.id });
      expect(notifications.map(({ text }) => text)).toContain(
        `Nouveau message de ${name}ette`,
      );
      expect(notifications.map(({ text }) => text)).not.toContain(
        `Nouveau message de ${name}`,
      );
      expect(
        await dataSource
          .getRepository(Conversation)
          .countBy({ beneficiaryId: beneficiary.id }),
      ).toBe(0);

      await send('get', '/my-surveys', beneficiary).expect(401);
      const { body } = await send(
        'get',
        `/beneficiaries/${beneficiary.id}`,
        administrator,
      ).expect(200);
      expect(body.anonymizedAt).not.toBeNull();
      const list = await send(
        'get',
        '/beneficiaries?search=anonymis&pageSize=100',
        administrator,
      ).expect(200);
      expect(list.body.beneficiaries).toEqual([]);
      await send(
        'post',
        `/beneficiaries/${beneficiary.id}/anonymize`,
        administrator,
      ).expect(404);
      await send(
        'get',
        `/beneficiaries/${beneficiary.id}/personal-data`,
        administrator,
      ).expect(404);
    });

    it('leaves the lines that may be about another person of the same name', async () => {
      const namesake = await createBeneficiary();
      const caseFile = await addCaseFile(beneficiary, new Date());
      const activity = {
        type: ActivityType.CaseFile,
        authorAccountId: agent.id,
        authorName: 'Agent',
        action: 'Test homonyme',
      };
      await dataSource.getRepository(ActivityLogEntry).insert([
        { ...activity, subject: `${caseFile.reference} · ${fullName()}` },
        { ...activity, subject: fullName() },
      ]);
      await send(
        'post',
        `/beneficiaries/${beneficiary.id}/anonymize`,
        administrator,
      ).expect(204);
      const activities = await dataSource.getRepository(ActivityLogEntry).find({
        where: { action: 'Test homonyme', authorAccountId: agent.id },
        order: { id: 'ASC' },
      });
      expect(activities.map(({ subject }) => subject)).toEqual([
        `${caseFile.reference} · Bénéficiaire anonymisé`,
        fullName(),
      ]);
      expect((await findAccount(namesake.id)).firstName).toBe('Aminata');
    });
  });

  describe('Retention periods', () => {
    const findCaseFile = (id: string) =>
      dataSource.getRepository(CaseFile).findOneByOrFail({ id });
    const makeOld = async (person: Person) =>
      dataSource
        .getRepository(UserAccount)
        .update(
          { id: person.id },
          { createdAt: monthsAgo(40), lastSignedInAt: monthsAgo(30) },
        );

    it('removes nothing while no period is defined', async () => {
      const caseFile = await addCaseFile(beneficiary, monthsAgo(200));
      await makeOld(beneficiary);
      await applyRetention();
      expect((await findCaseFile(caseFile.id)).archivedAt).toBeNull();
      expect((await findAccount(beneficiary.id)).anonymizedAt).toBeNull();
    });

    it('empties the case files closed for long enough only', async () => {
      const [expired, recent, open] = [
        await addCaseFile(beneficiary, monthsAgo(25)),
        await addCaseFile(beneficiary, monthsAgo(23)),
        await addCaseFile(beneficiary, null),
      ];
      const answered = await addCaseFile(beneficiary, monthsAgo(25));
      await dataSource
        .getRepository(Conversation)
        .update({ caseFileId: answered.id }, { lastMessageAt: new Date() });
      await setRetention({ closedCaseFilesInMonths: 24 });
      await applyRetention();
      const countDocuments = (caseFileId: string) =>
        dataSource.getRepository(CaseFileDocument).countBy({ caseFileId });
      expect((await findCaseFile(expired.id)).archivedAt).not.toBeNull();
      expect(await countDocuments(expired.id)).toBe(0);
      expect(
        await dataSource
          .getRepository(CaseFileEntry)
          .countBy({ caseFileId: expired.id }),
      ).toBe(0);
      for (const { id } of [recent, open, answered]) {
        expect((await findCaseFile(id)).archivedAt).toBeNull();
        expect(await countDocuments(id)).toBe(1);
      }
      const { body } = await send(
        'get',
        `/case-files/${expired.id}`,
        agent,
      ).expect(200);
      expect(body.archivedAt).not.toBeNull();
    });

    it('erases inactive people, unless a case file or a recent appointment keeps them', async () => {
      const [withCaseFile, withAppointment, recentlySignedIn] = [
        await createBeneficiary(),
        await createBeneficiary(),
        await createBeneficiary(),
      ];
      for (const person of [
        beneficiary,
        withCaseFile,
        withAppointment,
        recentlySignedIn,
      ])
        await makeOld(person);
      await dataSource
        .getRepository(UserAccount)
        .update({ id: recentlySignedIn.id }, { lastSignedInAt: new Date() });
      await addCaseFile(withCaseFile, monthsAgo(30));
      await dataSource.getRepository(Appointment).insert({
        beneficiaryId: withAppointment.id,
        agentId: agent.id,
        serviceOfferingId: serviceOffering.id,
        day: addMonths(today, -2),
        startTime: '16:00',
        endTime: '16:30',
        status: AppointmentStatus.Completed,
      });
      await setRetention({ inactiveAccountsInMonths: 24 });
      await applyRetention();
      expect((await findAccount(beneficiary.id)).anonymizedAt).not.toBeNull();
      for (const { id } of [withCaseFile, withAppointment, recentlySignedIn])
        expect((await findAccount(id)).anonymizedAt).toBeNull();
      // Une fois le dossier archivé, plus rien ne retient la fiche.
      await setRetention({
        inactiveAccountsInMonths: 24,
        closedCaseFilesInMonths: 24,
      });
      await applyRetention();
      expect((await findAccount(withCaseFile.id)).anonymizedAt).not.toBeNull();
    });

    it('removes the old lines of the activity log', async () => {
      const activity = {
        type: ActivityType.Account,
        authorAccountId: agent.id,
        authorName: 'Agent',
      };
      await dataSource.getRepository(ActivityLogEntry).insert([
        { ...activity, action: 'Test ancien', occurredAt: monthsAgo(13) },
        { ...activity, action: 'Test récent', occurredAt: monthsAgo(11) },
      ]);
      await setRetention({ activityLogInMonths: 12 });
      await applyRetention();
      const countActions = (action: string) =>
        dataSource
          .getRepository(ActivityLogEntry)
          .countBy({ action, authorAccountId: agent.id });
      expect(await countActions('Test ancien')).toBe(0);
      expect(await countActions('Test récent')).toBe(1);
    });
  });
});
