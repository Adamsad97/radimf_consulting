import type { StandardSchemaV1 } from '@standard-schema/spec';

export class InvalidInputError extends Error {}

/**
 * Schéma de validation d’un corps ou de paramètres de requête, sans librairie : `parse` renvoie les données nettoyées,
 * ou lève une InvalidInputError dont le message part dans la réponse 400.
 */
export const createInputSchema = <Body>(
  parse: (fields: Record<string, unknown>) => Body,
): StandardSchemaV1<unknown, Body> => ({
  '~standard': {
    version: 1,
    vendor: 'radimf',
    validate: (value) => {
      try {
        return {
          value: parse(
            typeof value === 'object' && value !== null
              ? (value as Record<string, unknown>)
              : {},
          ),
        };
      } catch (error) {
        if (error instanceof InvalidInputError)
          return { issues: [{ message: error.message }] };
        throw error;
      }
    },
  },
});

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (value: string): boolean => UUID_PATTERN.test(value);

export function readText(
  fields: Record<string, unknown>,
  fieldName: string,
  maximumLength = 200,
): string {
  const value = fields[fieldName];
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > maximumLength
  ) {
    throw new InvalidInputError(
      `${fieldName} must be a non-empty text of at most ${maximumLength} characters`,
    );
  }
  return value;
}
