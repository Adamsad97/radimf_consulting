import { BadRequestException } from '@nestjs/common';
import { InvalidInputError, isUuid, readText } from './create-input-schema.js';

export type InputFields = Record<string, unknown>;

export const toInputFields = (value: unknown): InputFields =>
  typeof value === 'object' && value !== null ? (value as InputFields) : {};

/** Validation dont les règles dépendent de l'adresse appelée : même réponse 400 qu'avec un schéma. */
export function parseInput<Value>(
  parse: (fields: InputFields) => Value,
  body: unknown,
): Value {
  try {
    return parse(toInputFields(body));
  } catch (error) {
    throw error instanceof InvalidInputError
      ? new BadRequestException(error.message)
      : error;
  }
}

export const readTrimmedText = (
  fields: InputFields,
  fieldName: string,
  maximumLength?: number,
): string => readText(fields, fieldName, maximumLength).trim();

export function readOptionalText(
  fields: InputFields,
  fieldName: string,
  maximumLength?: number,
): string {
  const value = fields[fieldName];
  const isEmpty =
    value === undefined ||
    value === null ||
    (typeof value === 'string' && !value.trim());
  return isEmpty ? '' : readTrimmedText(fields, fieldName, maximumLength);
}

export function readInteger(
  fields: InputFields,
  fieldName: string,
  minimum: number,
  maximum: number,
): number {
  const value = fields[fieldName];
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new InvalidInputError(
      `${fieldName} must be an integer between ${minimum} and ${maximum}`,
    );
  }
  return value;
}

export function readUuid(fields: InputFields, fieldName: string): string {
  const value = readText(fields, fieldName);
  if (!isUuid(value)) throw new InvalidInputError(`${fieldName} must be an id`);
  return value;
}

export const readOptionalUuid = (
  fields: InputFields,
  fieldName: string,
): string | undefined =>
  fields[fieldName] ? readUuid(fields, fieldName) : undefined;

export type Pagination = { page: number; pageSize: number };

/** Paramètres d'adresse : les nombres arrivent sous forme de texte. */
export function readPagination(fields: InputFields): Pagination {
  const readNumber = (
    fieldName: string,
    defaultValue: number,
    maximum: number,
  ) =>
    readInteger(
      {
        [fieldName]: Number(
          readOptionalText(fields, fieldName) || defaultValue,
        ),
      },
      fieldName,
      1,
      maximum,
    );
  return {
    page: readNumber('page', 1, 1_000_000),
    pageSize: readNumber('pageSize', 20, 100),
  };
}

export function readBoolean(fields: InputFields, fieldName: string): boolean {
  const value = fields[fieldName];
  if (typeof value !== 'boolean')
    throw new InvalidInputError(`${fieldName} must be true or false`);
  return value;
}

export function readList(
  fields: InputFields,
  fieldName: string,
  minimumLength: number,
  maximumLength: number,
): unknown[] {
  const list = fields[fieldName];
  if (
    !Array.isArray(list) ||
    list.length < minimumLength ||
    list.length > maximumLength
  ) {
    throw new InvalidInputError(
      `${fieldName} must be a list of ${minimumLength} to ${maximumLength} elements`,
    );
  }
  return list;
}

/** Date réelle au format AAAA-MM-JJ (le 30 février est refusé). */
export function readDate(fields: InputFields, fieldName: string): string {
  const text = readText(fields, fieldName, 10);
  const date = new Date(`${text}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(text) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== text
  ) {
    throw new InvalidInputError(`${fieldName} must be a date (YYYY-MM-DD)`);
  }
  return text;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function readTime(fields: InputFields, fieldName: string): string {
  const value = fields[fieldName];
  if (typeof value !== 'string' || !TIME_PATTERN.test(value))
    throw new InvalidInputError(`${fieldName} must be a time (HH:MM)`);
  return value;
}

/** Sans dernier jour, la période dure un seul jour. */
export function readDayRange(fields: InputFields): {
  firstDay: string;
  lastDay: string;
} {
  const firstDay = readDate(fields, 'firstDay');
  const lastDay = fields.lastDay ? readDate(fields, 'lastDay') : firstDay;
  if (lastDay < firstDay)
    throw new InvalidInputError('lastDay must not be before firstDay');
  return { firstDay, lastDay };
}

/** Sans tenir compte des majuscules : « Document expiré » et « document expiré » sont identiques. */
export function requireDistinct(labels: string[], fieldName: string): void {
  if (
    new Set(labels.map((label) => label.toLocaleLowerCase('fr'))).size !==
    labels.length
  ) {
    throw new InvalidInputError(
      `${fieldName} must not contain the same text twice`,
    );
  }
}

export function readDistinctLabels(
  fields: InputFields,
  fieldName: string,
  minimumLength: number,
  maximumLength = 50,
): string[] {
  const labels = readList(fields, fieldName, minimumLength, maximumLength).map(
    (label) => readTrimmedText({ [fieldName]: label }, fieldName),
  );
  requireDistinct(labels, fieldName);
  return labels;
}

export function readChoice<Choice extends string>(
  fields: InputFields,
  fieldName: string,
  choices: readonly Choice[],
): Choice {
  const choice = choices.find(
    (knownChoice) => knownChoice === fields[fieldName],
  );
  if (!choice)
    throw new InvalidInputError(
      `${fieldName} must be one of: ${choices.join(', ')}`,
    );
  return choice;
}

export type SortedPagination = Pagination & { order: 'ASC' | 'DESC' };

/** Du plus récent au plus ancien, sauf si `order` vaut « oldest ». */
export const readSortedPagination = (
  fields: InputFields,
): SortedPagination => ({
  ...readPagination(fields),
  order: fields.order === 'oldest' ? 'ASC' : 'DESC',
});
