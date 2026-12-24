import {
  InvalidInputError,
  readText,
} from '../validation/create-input-schema.js';
import { normalizeEmail, normalizePhoneNumber } from './account-identifiers.js';
import { AgentPermission, type UserAccount } from './user-account.entity.js';

/** Personne qui se connecte : l'adresse e-mail est obligatoire. */
export type ContactDetails = Pick<
  UserAccount,
  'firstName' | 'lastName' | 'phoneNumber'
> & { email: string };
/** Bénéficiaire : l'agence doit pouvoir l'appeler, l'adresse e-mail est facultative. */
export type BeneficiaryDetails = Pick<
  UserAccount,
  'firstName' | 'lastName' | 'email'
> & { phoneNumber: string };

/** Lettres (accents compris), espaces, tirets, apostrophes et points : « Jean-Pierre », « N'Diaye ». */
const NAME_PATTERN = /^\p{L}[\p{L}\p{M}' .’-]*$/u;

function readName(fields: Record<string, unknown>, fieldName: string): string {
  const name = readText(fields, fieldName, 100).trim();
  if (!NAME_PATTERN.test(name))
    throw new InvalidInputError(
      `${fieldName} must contain only letters, spaces, hyphens or apostrophes`,
    );
  return name;
}

function readEmail(fields: Record<string, unknown>): string {
  const email = normalizeEmail(readText(fields, 'email', 254));
  if (!email)
    throw new InvalidInputError('email must be a valid email address');
  return email;
}

function readPhoneNumber(fields: Record<string, unknown>): string {
  const phoneNumber = normalizePhoneNumber(readText(fields, 'phoneNumber', 30));
  if (!phoneNumber)
    throw new InvalidInputError(
      'phoneNumber must be a valid French phone number',
    );
  return phoneNumber;
}

export const readContactDetails = (
  fields: Record<string, unknown>,
): ContactDetails => ({
  firstName: readName(fields, 'firstName'),
  lastName: readName(fields, 'lastName'),
  email: readEmail(fields),
  phoneNumber: fields.phoneNumber ? readPhoneNumber(fields) : null,
});

export const readBeneficiaryDetails = (
  fields: Record<string, unknown>,
): BeneficiaryDetails => ({
  firstName: readName(fields, 'firstName'),
  lastName: readName(fields, 'lastName'),
  email: fields.email ? readEmail(fields) : null,
  phoneNumber: readPhoneNumber(fields),
});

export function readAgentPermissions({
  agentPermissions,
}: Record<string, unknown>): AgentPermission[] {
  const knownPermissions = Object.values(AgentPermission);
  if (
    !Array.isArray(agentPermissions) ||
    !agentPermissions.every((permission) =>
      knownPermissions.includes(permission),
    )
  ) {
    throw new InvalidInputError(
      `agentPermissions must be a list among: ${knownPermissions.join(', ')}`,
    );
  }
  return knownPermissions.filter((permission) =>
    agentPermissions.includes(permission),
  );
}
