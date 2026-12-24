import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import type { Environment } from './config/environment.js';
import { configureApplication } from './configure-application.js';

async function bootstrap() {
  const app = configureApplication(
    await NestFactory.create<NestExpressApplication>(AppModule),
  );
  await app.listen(
    app
      .get<ConfigService<Environment, true>>(ConfigService)
      .get('PORT', { infer: true }),
  );
}
await bootstrap();
