import {
  createInputSchema,
  InvalidInputError,
  isUuid,
  readText,
} from '../validation/create-input-schema.js';
import { readPagination, type Pagination } from '../validation/readers.js';
import { ActivityType } from './activity-log-entry.entity.js';

export type Audience = 'staff' | 'beneficiaries';
export type ActivityLogFilters = {
  audience: Audience;
  type?: ActivityType;
  /** Compte de l'auteur, ou « system » pour les actions automatiques. */
  author?: string;
  since?: Date;
  search?: string;
  order: 'ASC' | 'DESC';
};
export type ActivityLogPage = ActivityLogFilters & Pagination;

const readOptionalText = (
  fields: Record<string, unknown>,
  fieldName: string,
) =>
  fields[fieldName] === undefined || fields[fieldName] === ''
    ? undefined
    : readText(fields, fieldName);

function readAudience(fields: Record<string, unknown>): Audience {
  const { audience } = fields;
  if (audience !== 'staff' && audience !== 'beneficiaries')
    throw new InvalidInputError('audience must be "staff" or "beneficiaries"');
  return audience;
}

function readFilters(fields: Record<string, unknown>): ActivityLogFilters {
  const requestedType = readOptionalText(fields, 'type');
  const type = Object.values(ActivityType).find(
    (knownType) => knownType === requestedType,
  );
  if (requestedType && !type) throw new InvalidInputError('type is unknown');
  const author = readOptionalText(fields, 'author');
  if (author && author !== 'system' && !isUuid(author))
    throw new InvalidInputError('author must be an account id or "system"');
  const sinceText = readOptionalText(fields, 'since');
  const since = sinceText ? new Date(sinceText) : undefined;
  if (since && Number.isNaN(since.getTime()))
    throw new InvalidInputError('since must be a date');
  const order = readOptionalText(fields, 'order') ?? 'newest';
  if (order !== 'newest' && order !== 'oldest')
    throw new InvalidInputError('order must be "newest" or "oldest"');
  return {
    audience: readAudience(fields),
    type,
    author,
    since,
    search: readOptionalText(fields, 'search'),
    order: order === 'newest' ? 'DESC' : 'ASC',
  };
}

export const activityLogAudienceSchema = createInputSchema<{
  audience: Audience;
}>((fields) => ({ audience: readAudience(fields) }));
export const activityLogFiltersSchema =
  createInputSchema<ActivityLogFilters>(readFilters);
export const activityLogPageSchema = createInputSchema<ActivityLogPage>(
  (fields) => ({
    ...readFilters(fields),
    ...readPagination(fields),
  }),
);
