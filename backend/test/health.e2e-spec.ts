import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApplication } from './create-test-application.js';

describe('GET /health', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    ({ app } = await createTestApplication());
  });
  afterAll(() => app.close());

  it('answers ok when the database is reachable', () =>
    request(app.getHttpServer()).get('/health').expect(200, { status: 'ok' }));
});
