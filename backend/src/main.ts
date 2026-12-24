import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // 3001 par défaut : le port 3000 est celui du frontend Next.js.
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
