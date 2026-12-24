import {
  readBeneficiaryDetails,
  type BeneficiaryDetails,
} from '../user-accounts/read-contact-details.js';
import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';
import {
  readBoolean,
  readChoice,
  readOptionalText,
  readPagination,
  readUuid,
  type Pagination,
} from '../validation/readers.js';

const MINIMUM_SEARCH_LENGTH = 2;
const SITUATIONS = [
  'with-account',
  'without-account',
  'without-email',
] as const;
const PRIVATE_FIELDS = ['email', 'phoneNumber'] as const;

export type PrivateField = (typeof PRIVATE_FIELDS)[number];
export type BeneficiarySearch = Pagination & {
  search: string;
  /** Un agent, ou les bénéficiaires sans agent. */
  referentAgentId?: string;
  situation?: (typeof SITUATIONS)[number];
};
/** `referentAgentId` : choisi par un administrateur seulement ; un agent devient lui-même le référent. */
export type NewBeneficiary = {
  details: BeneficiaryDetails;
  referentAgentId: string | null;
  mustSendInvitation: boolean;
};

export const UNASSIGNED = 'unassigned';

export const beneficiarySearchSchema = createInputSchema<BeneficiarySearch>(
  (fields) => {
    const search = readOptionalText(fields, 'search');
    if (search.length > 0 && search.length < MINIMUM_SEARCH_LENGTH)
      throw new InvalidInputError(
        `search must contain at least ${MINIMUM_SEARCH_LENGTH} characters`,
      );
    return {
      ...readPagination(fields),
      search,
      referentAgentId:
        !fields.referentAgentId || fields.referentAgentId === UNASSIGNED
          ? (fields.referentAgentId as string) || undefined
          : readUuid(fields, 'referentAgentId'),
      situation: fields.situation
        ? readChoice(fields, 'situation', SITUATIONS)
        : undefined,
    };
  },
);

export const createBeneficiarySchema = createInputSchema<NewBeneficiary>(
  (fields) => {
    const details = readBeneficiaryDetails(fields);
    const mustSendInvitation = readBoolean(fields, 'sendInvitation');
    if (mustSendInvitation && !details.email)
      throw new InvalidInputError('email is required to send an invitation');
    return {
      details,
      mustSendInvitation,
      referentAgentId: fields.referentAgentId
        ? readUuid(fields, 'referentAgentId')
        : null,
    };
  },
);

export const updateBeneficiarySchema = createInputSchema<BeneficiaryDetails>(
  readBeneficiaryDetails,
);

export const revealBeneficiaryFieldSchema = createInputSchema<{
  field: PrivateField;
}>((fields) => ({
  field: readChoice(fields, 'field', PRIVATE_FIELDS),
}));
