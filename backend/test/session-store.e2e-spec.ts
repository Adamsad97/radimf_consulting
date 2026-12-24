import { authenticationStoreContract } from '@nestjs/authentication/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DatabaseSessionStore } from '../src/authentication/session.store.js';
import { createTestApplication } from './create-test-application.js';

/** Vérifications officielles de @nestjs/authentication, accès simultanés compris. */
describe('DatabaseSessionStore', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    ({ app } = await createTestApplication());
  });
  afterAll(() => app.close());

  const contractCases = authenticationStoreContract(
    () => ({ sessions: app.get(DatabaseSessionStore, { strict: false }) }),
    {
      contracts: ['sessions'],
      concurrent: true,
    },
  );
  it.each(
    contractCases.map(
      (contractCase) => [contractCase.name, contractCase] as const,
    ),
  )('%s', (_name, contractCase) => contractCase.run());
});
