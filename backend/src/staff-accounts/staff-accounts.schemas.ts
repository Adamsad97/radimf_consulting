import {
  readAgentPermissions,
  readContactDetails,
  type ContactDetails,
} from '../user-accounts/read-contact-details.js';
import type { AgentPermission } from '../user-accounts/user-account.entity.js';
import {
  createInputSchema,
  InvalidInputError,
  isUuid,
  readText,
} from '../validation/create-input-schema.js';

const PRIVATE_FIELDS = ['email', 'phoneNumber', 'staffCode'] as const;

export type PrivateField = (typeof PRIVATE_FIELDS)[number];
/** `agentPermissions` est ignoré pour un administrateur : il a tous les droits de son rôle. */
export type StaffAccountChanges = ContactDetails & {
  agentPermissions: AgentPermission[];
};
export type Suspension = { substituteAccountId: string; reason: string };

const readReason = (fields: Record<string, unknown>) =>
  readText(fields, 'reason').trim();

export const staffAccountSearchSchema = createInputSchema<{ search: string }>(
  (fields) => ({ search: fields.search ? readText(fields, 'search') : '' }),
);

export const updateStaffAccountSchema = createInputSchema<StaffAccountChanges>(
  (fields) => ({
    ...readContactDetails(fields),
    agentPermissions:
      fields.agentPermissions === undefined ? [] : readAgentPermissions(fields),
  }),
);

export const suspendStaffAccountSchema = createInputSchema<Suspension>(
  (fields) => {
    const substituteAccountId = readText(fields, 'substituteAccountId');
    if (!isUuid(substituteAccountId))
      throw new InvalidInputError('substituteAccountId must be an account id');
    return { substituteAccountId, reason: readReason(fields) };
  },
);

export const deactivateStaffAccountSchema = createInputSchema<{
  reason: string;
}>((fields) => ({ reason: readReason(fields) }));

export const revealPrivateFieldSchema = createInputSchema<{
  field: PrivateField;
}>((fields) => {
  const field = PRIVATE_FIELDS.find(
    (knownField) => knownField === fields.field,
  );
  if (!field)
    throw new InvalidInputError(
      `field must be one of: ${PRIVATE_FIELDS.join(', ')}`,
    );
  return { field };
});
