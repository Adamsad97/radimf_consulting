import { createInputSchema } from '../validation/create-input-schema.js';
import {
  readChoice,
  readOptionalText,
  readSortedPagination,
  readTrimmedText,
  readUuid,
  toInputFields,
  type InputFields,
  type SortedPagination,
} from '../validation/readers.js';
import type { SurveyTarget } from './survey-invitations.service.js';
import { SurveySubject } from './survey.entity.js';

const RATING_LEVELS = ['low', 'good'] as const;

export type SubmittedSurvey = {
  /** Vérifiées ensuite, selon les questions réglées par l'administrateur. */
  answers: InputFields;
  /** Accord de la personne pour publier son commentaire comme témoignage. */
  isPublicationAccepted: boolean;
  signature: string;
};
export type SubjectFilter = { subject?: SurveySubject };
export type CommentSearch = SortedPagination &
  SubjectFilter & { ratingLevel?: (typeof RATING_LEVELS)[number] };

const readSubject = (fields: InputFields): SubjectFilter => ({
  subject: fields.subject
    ? readChoice(fields, 'subject', Object.values(SurveySubject))
    : undefined,
});
const readSubmittedSurvey = (fields: InputFields): SubmittedSurvey => ({
  answers: toInputFields(fields.answers),
  isPublicationAccepted: fields.isPublicationAccepted === true,
  signature: readOptionalText(fields, 'signature', 40),
});
const readToken = (fields: InputFields) => ({
  token: readTrimmedText(fields, 'token'),
});

export const surveyTokenSchema = createInputSchema<{ token: string }>(
  readToken,
);
export const submittedSurveySchema =
  createInputSchema<SubmittedSurvey>(readSubmittedSurvey);
export const surveyByLinkSchema = createInputSchema<
  SubmittedSurvey & { token: string }
>((fields) => ({
  ...readSubmittedSurvey(fields),
  ...readToken(fields),
}));
export const surveyTargetSchema = createInputSchema<SurveyTarget>((fields) =>
  fields.workshopSessionId
    ? { workshopSessionId: readUuid(fields, 'workshopSessionId') }
    : { beneficiaryId: readUuid(fields, 'beneficiaryId') },
);
export const subjectFilterSchema =
  createInputSchema<SubjectFilter>(readSubject);
export const commentSearchSchema = createInputSchema<CommentSearch>(
  (fields) => ({
    ...readSortedPagination(fields),
    ...readSubject(fields),
    ratingLevel: fields.ratingLevel
      ? readChoice(fields, 'ratingLevel', RATING_LEVELS)
      : undefined,
  }),
);
