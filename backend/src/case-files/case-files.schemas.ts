import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';
import {
  readBoolean,
  readDate,
  readDistinctLabels,
  readList,
  readOptionalText,
  readPagination,
  readTrimmedText,
  readUuid,
  type InputFields,
  type Pagination,
} from '../validation/readers.js';
import { SharingMode } from './case-file.entity.js';

const MAXIMUM_TEXT_LENGTH = 10_000;
/** Une note trop courte n'aide pas l'agent qui reprend le dossier. */
const MINIMUM_TRANSFER_NOTE_LENGTH = 30;

const CASE_FILE_TABS = ['open', 'closed', 'shared'] as const;
export type CaseFileTab = (typeof CASE_FILE_TABS)[number];
export type CaseFileSearch = Pagination & {
  /** Absent : tous les dossiers accessibles. */
  tab?: CaseFileTab;
  search: string;
  beneficiaryId?: string;
  agentId?: string;
  order: 'ASC' | 'DESC';
};
export type NewCaseFile = { beneficiaryId: string; caseFileTypeId: string };
export type Transfer = {
  agentId: string;
  note: string;
  isBeneficiaryInformed: boolean;
};
export type Sharing = {
  mode: SharingMode;
  invitedAgentIds: string[];
  question: string;
};
export type NewReport = { title: string; text: string };
export type NewFollowUpAction = { day: string; action: string };

const readOptionalUuid = (
  fields: InputFields,
  fieldName: string,
): string | undefined =>
  fields[fieldName] ? readUuid(fields, fieldName) : undefined;

export const caseFileSearchSchema = createInputSchema<CaseFileSearch>(
  (fields) => {
    const tab = CASE_FILE_TABS.find(
      (possibleTab) => possibleTab === fields.tab,
    );
    if (fields.tab && !tab)
      throw new InvalidInputError(
        `tab must be among: ${CASE_FILE_TABS.join(', ')}`,
      );
    return {
      ...readPagination(fields),
      tab,
      search: readOptionalText(fields, 'search'),
      beneficiaryId: readOptionalUuid(fields, 'beneficiaryId'),
      agentId: readOptionalUuid(fields, 'agentId'),
      order: fields.order === 'oldest' ? 'ASC' : 'DESC',
    };
  },
);
export const newCaseFileSchema = createInputSchema<NewCaseFile>((fields) => ({
  beneficiaryId: readUuid(fields, 'beneficiaryId'),
  caseFileTypeId: readUuid(fields, 'caseFileTypeId'),
}));
export const transferSchema = createInputSchema<Transfer>((fields) => {
  const note = readTrimmedText(fields, 'note', MAXIMUM_TEXT_LENGTH);
  if (note.length < MINIMUM_TRANSFER_NOTE_LENGTH)
    throw new InvalidInputError(
      `note must contain at least ${MINIMUM_TRANSFER_NOTE_LENGTH} characters`,
    );
  return {
    agentId: readUuid(fields, 'agentId'),
    note,
    isBeneficiaryInformed: readBoolean(fields, 'isBeneficiaryInformed'),
  };
});
export const sharingSchema = createInputSchema<Sharing>((fields) => {
  const mode = Object.values(SharingMode).find(
    (possibleMode) => possibleMode === fields.mode,
  );
  if (!mode)
    throw new InvalidInputError(
      `mode must be among: ${Object.values(SharingMode).join(', ')}`,
    );
  return {
    mode,
    invitedAgentIds:
      mode === SharingMode.SelectedAgents
        ? [
            ...new Set(
              readList(fields, 'invitedAgentIds', 1, 100).map((agentId) =>
                readUuid({ invitedAgentIds: agentId }, 'invitedAgentIds'),
              ),
            ),
          ]
        : [],
    question:
      mode === SharingMode.Private
        ? ''
        : readTrimmedText(fields, 'question', MAXIMUM_TEXT_LENGTH),
  };
});
export const textSchema = createInputSchema<{ text: string }>((fields) => ({
  text: readTrimmedText(fields, 'text', MAXIMUM_TEXT_LENGTH),
}));
export const reportSchema = createInputSchema<NewReport>((fields) => ({
  title: readTrimmedText(fields, 'title'),
  text: readTrimmedText(fields, 'text', MAXIMUM_TEXT_LENGTH),
}));
export const followUpActionSchema = createInputSchema<NewFollowUpAction>(
  (fields) => ({
    day: readDate(fields, 'day'),
    action: readTrimmedText(fields, 'action'),
  }),
);
export const followUpStatusSchema = createInputSchema<{ isDone: boolean }>(
  (fields) => ({
    isDone: readBoolean(fields, 'isDone'),
  }),
);
export const associationSchema = createInputSchema<{ beneficiaryId: string }>(
  (fields) => ({
    beneficiaryId: readUuid(fields, 'beneficiaryId'),
  }),
);
export const documentRequestSchema = createInputSchema<{ names: string[] }>(
  (fields) => ({
    names: readDistinctLabels(fields, 'names', 1, 20),
  }),
);
export const documentRefusalSchema = createInputSchema<{ reason: string }>(
  (fields) => ({
    reason: readTrimmedText(fields, 'reason'),
  }),
);
/** Sans pièce demandée, le fichier est un document complémentaire. */
export const documentUploadSchema = createInputSchema<{
  requestedDocumentId?: string;
}>((fields) => ({
  requestedDocumentId: readOptionalUuid(fields, 'requestedDocumentId'),
}));
export const linkTokenSchema = createInputSchema<{ token: string }>(
  (fields) => ({
    token: readTrimmedText(fields, 'token'),
  }),
);
export const linkCodeSchema = createInputSchema<{
  token: string;
  code: string;
}>((fields) => {
  const code = readTrimmedText(fields, 'code');
  if (!/^\d{6}$/.test(code))
    throw new InvalidInputError('code must contain 6 digits');
  return { token: readTrimmedText(fields, 'token'), code };
});
