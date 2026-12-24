export type SmtpSettings = {
  host: string;
  port: number;
  user: string;
  password: string;
};

export type Environment = {
  PORT: number;
  /** Adresse publique du site, pour les liens des e-mails. */
  FRONTEND_URL: string;
  DATABASE_HOST: string;
  DATABASE_PORT: number;
  DATABASE_NAME: string;
  DATABASE_USER: string;
  DATABASE_PASSWORD: string;
  /** Dossier des pièces reçues, jamais accessible par le site. */
  DOCUMENTS_DIRECTORY: string;
  MAIL_FROM: string;
  /** Absent : les e-mails sont écrits dans des fichiers au lieu d'être envoyés (développement). */
  SMTP?: SmtpSettings;
};

function parsePort(variableName: string, value: unknown): number {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error(
      `${variableName} must be a port number between 1 and 65535.`,
    );
  return port;
}

function requireText(variableName: string, value: unknown): string {
  if (typeof value !== 'string' || !value.trim())
    throw new Error(`${variableName} is required: see .env.example.`);
  return value;
}

function readFrontendUrl({
  FRONTEND_URL,
  NODE_ENV,
}: Record<string, unknown>): string {
  const url = requireText(
    'FRONTEND_URL',
    FRONTEND_URL ??
      (NODE_ENV === 'production' ? undefined : 'http://localhost:3000'),
  );
  if (!/^https?:$/.test(URL.parse(url)?.protocol ?? ''))
    throw new Error('FRONTEND_URL must be a web address.');
  return url;
}

function readSmtpSettings(
  variables: Record<string, unknown>,
): SmtpSettings | undefined {
  const mailTransport = variables.MAIL_TRANSPORT ?? 'file';
  if (mailTransport === 'file') {
    if (variables.NODE_ENV === 'production')
      throw new Error('MAIL_TRANSPORT must be "smtp" in production.');
    return undefined;
  }
  if (mailTransport !== 'smtp')
    throw new Error('MAIL_TRANSPORT must be "file" or "smtp".');
  return {
    host: requireText('SMTP_HOST', variables.SMTP_HOST),
    port: parsePort('SMTP_PORT', variables.SMTP_PORT ?? 587),
    user: requireText('SMTP_USER', variables.SMTP_USER),
    password: requireText('SMTP_PASSWORD', variables.SMTP_PASSWORD),
  };
}

/** Vérifie la configuration au démarrage : une valeur absente ou invalide arrête l'application. */
export const validateEnvironment = (
  variables: Record<string, unknown>,
): Environment => ({
  // 3001 par défaut : le port 3000 est celui du frontend Next.js.
  PORT: parsePort('PORT', variables.PORT ?? 3001),
  FRONTEND_URL: readFrontendUrl(variables),
  DATABASE_HOST: requireText('DATABASE_HOST', variables.DATABASE_HOST),
  DATABASE_PORT: parsePort('DATABASE_PORT', variables.DATABASE_PORT ?? 5432),
  DATABASE_NAME: requireText('DATABASE_NAME', variables.DATABASE_NAME),
  DATABASE_USER: requireText('DATABASE_USER', variables.DATABASE_USER),
  DATABASE_PASSWORD: requireText(
    'DATABASE_PASSWORD',
    variables.DATABASE_PASSWORD,
  ),
  DOCUMENTS_DIRECTORY: requireText(
    'DOCUMENTS_DIRECTORY',
    variables.DOCUMENTS_DIRECTORY ??
      (variables.NODE_ENV === 'production' ? undefined : 'var/documents'),
  ),
  MAIL_FROM: requireText('MAIL_FROM', variables.MAIL_FROM),
  SMTP: readSmtpSettings(variables),
});
