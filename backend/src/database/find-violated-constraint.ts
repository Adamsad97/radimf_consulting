import { QueryFailedError } from 'typeorm';

/** Nom de la contrainte PostgreSQL refusée, pour répondre par un message précis. */
export const findViolatedConstraint = (error: unknown): string | undefined =>
  error instanceof QueryFailedError
    ? (error.driverError as { constraint?: string }).constraint
    : undefined;
