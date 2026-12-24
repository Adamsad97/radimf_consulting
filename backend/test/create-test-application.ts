import { PasswordHasher } from '@nestjs/authentication';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { In, Like, MoreThanOrEqual, type DataSource } from 'typeorm';
import { ActivityLogEntry } from '../src/activity-log/activity-log-entry.entity.js';
import { AppModule } from '../src/app.module.js';
import { Appointment } from '../src/appointments/appointment.entity.js';
import { CaseFile } from '../src/case-files/case-file.entity.js';
import { SessionEntity } from '../src/authentication/session.entity.js';
import { Conversation } from '../src/conversations/conversation.entity.js';
import { SentEmail } from '../src/emails/sent-email.entity.js';
import { WorkshopSession } from '../src/workshops/workshop.entity.js';
import { configureApplication } from '../src/configure-application.js';
import {
  getFullName,
  UserAccount,
} from '../src/user-accounts/user-account.entity.js';

/** Application complète sur la base de test ; seuls l'envoi des e-mails et le coût du hachage sont remplacés. */
export async function createTestApplication() {
  const mailbox = new InMemoryMailTransport();
  const testingModule = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailTransport)
    .useValue(mailbox)
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    .compile();
  const app = configureApplication(
    testingModule.createNestApplication<NestExpressApplication>(),
  );
  await app.init();
  return { app, mailbox };
}

/** Efface les comptes d'un test, leurs sessions et leurs traces au journal, sans toucher au reste de la base. */
export async function deleteTestAccounts(
  dataSource: DataSource,
  accounts: UserAccount[],
): Promise<void> {
  const accountIds = accounts.map(({ id }) => id);
  const testStart = accounts
    .map(({ createdAt }) => createdAt)
    .sort((first, second) => first.getTime() - second.getTime())[0];
  await dataSource.getRepository(ActivityLogEntry).delete([
    { authorAccountId: In(accountIds) },
    {
      subject: In(accounts.map(getFullName)),
      occurredAt: MoreThanOrEqual(testStart),
    },
  ]);
  // Les visiteurs sans fiche ont aussi une adresse de test.
  await dataSource.getRepository(SentEmail).delete({
    recipientAddress: Like('%@example.org'),
    lastAttemptAt: MoreThanOrEqual(testStart),
  });
  await dataSource
    .getRepository(Conversation)
    .delete({ beneficiaryId: In(accountIds) });
  await dataSource
    .getRepository(WorkshopSession)
    .delete({ facilitatorId: In(accountIds) });
  await dataSource
    .getRepository(CaseFile)
    .delete([{ agentId: In(accountIds) }, { beneficiaryId: In(accountIds) }]);
  await dataSource
    .getRepository(Appointment)
    .delete([{ agentId: In(accountIds) }, { beneficiaryId: In(accountIds) }]);
  await dataSource
    .getRepository(SessionEntity)
    .delete({ userId: In(accountIds) });
  await dataSource.getRepository(UserAccount).delete({ id: In(accountIds) });
}
