import { createInputSchema } from '../validation/create-input-schema.js';
import {
  readOptionalText,
  readOptionalUuid,
  readPagination,
  readTrimmedText,
  type Pagination,
} from '../validation/readers.js';

const MAXIMUM_MESSAGE_LENGTH = 5000;

export type NewConversation = {
  /** Indiqué par un agent ; un bénéficiaire écrit toujours en son nom. */
  beneficiaryId?: string;
  caseFileId?: string;
  subject: string;
  text: string;
};
export type NewMessage = {
  text: string;
  /** Dossier qui reçoit le document d'un bénéficiaire, si la conversation n'est liée à aucun. */
  caseFileId?: string;
};

export const conversationPageSchema =
  createInputSchema<Pagination>(readPagination);
export const newConversationSchema = createInputSchema<NewConversation>(
  (fields) => ({
    beneficiaryId: readOptionalUuid(fields, 'beneficiaryId'),
    caseFileId: readOptionalUuid(fields, 'caseFileId'),
    subject: readTrimmedText(fields, 'subject'),
    text: readTrimmedText(fields, 'text', MAXIMUM_MESSAGE_LENGTH),
  }),
);
export const newMessageSchema = createInputSchema<NewMessage>((fields) => ({
  text: readOptionalText(fields, 'text', MAXIMUM_MESSAGE_LENGTH),
  caseFileId: readOptionalUuid(fields, 'caseFileId'),
}));
