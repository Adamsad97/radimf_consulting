import type { NestExpressApplication } from '@nestjs/platform-express';

/** Réglages HTTP communs à l'application et aux tests. */
export function configureApplication(
  app: NestExpressApplication,
): NestExpressApplication {
  // Le front (même machine) transmet l'adresse IP du visiteur : sans cela, tous partageraient les mêmes limites.
  app.set('trust proxy', 'loopback');
  app.enableCsrfProtection();
  app.enableShutdownHooks();
  return app;
}
