import {
  readAgentPermissions,
  readContactDetails,
  type ContactDetails,
} from '../user-accounts/read-contact-details.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import type { NewStaffAccount } from '../user-accounts/user-accounts.service.js';
import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';

export const inviteBeneficiarySchema =
  createInputSchema<ContactDetails>(readContactDetails);

export const inviteStaffMemberSchema = createInputSchema<NewStaffAccount>(
  (fields) => {
    const { role } = fields;
    if (role === UserRole.Administrator)
      return { ...readContactDetails(fields), role };
    if (role === UserRole.Agent)
      return {
        ...readContactDetails(fields),
        role,
        agentPermissions: readAgentPermissions(fields),
      };
    throw new InvalidInputError('role must be "agent" or "administrator"');
  },
);
