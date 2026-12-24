import {
  InvalidInputError,
  readText,
} from '../validation/create-input-schema.js';
import { normalizeEmail, normalizePhoneNumber } from './account-identifiers.js';
import { AgentPermission, type UserAccount } from './user-account.entity.js';

export type ContactDetails = Pick<
  UserAccount,
  'firstName' | 'lastName' | 'email' | 'phoneNumber'
>;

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

export function readContactDetails(
  fields: Record<string, unknown>,
): ContactDetails {
  const email = normalizeEmail(readText(fields, 'email', 254));
  if (!email)
    throw new InvalidInputError('email must be a valid email address');
  const isPhoneNumberGiven =
    fields.phoneNumber !== undefined &&
    fields.phoneNumber !== null &&
    fields.phoneNumber !== '';
  const phoneNumber = isPhoneNumberGiven
    ? normalizePhoneNumber(readText(fields, 'phoneNumber', 30))
    : null;
  if (isPhoneNumberGiven && !phoneNumber)
    throw new InvalidInputError(
      'phoneNumber must be a valid French phone number',
    );
  return {
    firstName: readName(fields, 'firstName'),
    lastName: readName(fields, 'lastName'),
    email,
    phoneNumber,
  };
}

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
