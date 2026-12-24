import { createHash, randomBytes } from 'node:crypto';

/** Jeton impossible à deviner (256 bits). Seule son empreinte est gardée en base. */
export const createSecretToken = (): string =>
  randomBytes(32).toString('base64url');
export const hashSecret = (secret: string): string =>
  createHash('sha256').update(secret).digest('hex');
