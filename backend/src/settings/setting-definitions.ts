import {
  normalizeEmail,
  normalizePhoneNumber,
} from '../user-accounts/account-identifiers.js';
import { InvalidInputError } from '../validation/create-input-schema.js';
import {
  readBoolean,
  readDistinctLabels,
  readInteger,
  readList,
  readOptionalText,
  readTrimmedText,
  toInputFields,
  type InputFields,
} from '../validation/readers.js';

type Agency = {
  name: string;
  slogan: string;
  postalAddress: string;
  serviceArea: string;
  phoneNumber: string;
  email: string;
};
/** Heures au format « HH:MM ». */
type OpeningPeriod = { startTime: string; endTime: string };
/** Un élément par jour, du lundi au dimanche. */
type OpeningHours = { days: { isOpen: boolean; periods: OpeningPeriod[] }[] };
type TimeLimits = {
  bookingHorizonInMonths: number;
  appointmentChangeDeadlineInHours: number;
  documentReminderInDays: number;
  uploadLinkLifetimeInDays: number;
};
type AcceptedDocuments = {
  maximumSizeInMegabytes: number;
  formats: DocumentFormat[];
};
/** null : durée pas encore fixée, donc aucune suppression automatique. */
type DataRetention = {
  closedCaseFilesInMonths: number | null;
  inactiveAccountsInMonths: number | null;
  activityLogInMonths: number | null;
};
type Reasons = { reasons: string[] };

export type SettingValues = {
  agency: Agency;
  'opening-hours': OpeningHours;
  'time-limits': TimeLimits;
  'accepted-documents': AcceptedDocuments;
  'data-retention': DataRetention;
  'document-refusal-reasons': Reasons;
  'blocked-slot-reasons': Reasons;
  'appointment-cancellation-reasons': Reasons;
};
export type SettingKey = keyof SettingValues;

type SettingDefinition<Value> = {
  /** Action inscrite au journal. */
  updateAction: string;
  defaultValue: Value;
  read: (fields: InputFields) => Value;
  /** Précision ajoutée au journal, par exemple « relance des pièces 7 → 10 jours ». */
  describeChanges?: (previousValue: Value, newValue: Value) => string;
};

const DOCUMENT_FORMATS = ['pdf', 'jpg', 'png', 'heic', 'word'] as const;
export type DocumentFormat = (typeof DOCUMENT_FORMATS)[number];

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAXIMUM_RETENTION_IN_MONTHS = 240;
const TIME_LIMIT_LABELS: Record<
  keyof TimeLimits,
  [label: string, unit: string]
> = {
  bookingHorizonInMonths: ["réservation à l'avance", 'mois'],
  appointmentChangeDeadlineInHours: ["modification d'un rendez-vous", 'h'],
  documentReminderInDays: ['relance des pièces', 'j'],
  uploadLinkLifetimeInDays: ["validité du lien d'envoi", 'j'],
};

function readOpeningPeriod(value: unknown): OpeningPeriod {
  const { startTime, endTime } = toInputFields(value);
  if (
    typeof startTime !== 'string' ||
    typeof endTime !== 'string' ||
    !TIME_PATTERN.test(startTime) ||
    !TIME_PATTERN.test(endTime)
  ) {
    throw new InvalidInputError('startTime and endTime must be times (HH:MM)');
  }
  // Les heures « HH:MM » se comparent directement.
  if (endTime <= startTime)
    throw new InvalidInputError('A period must end after it starts');
  return { startTime, endTime };
}

function readOpeningHours(fields: InputFields): OpeningHours {
  const days = readList(fields, 'days', 7, 7).map((value) => {
    const day = toInputFields(value);
    if (!readBoolean(day, 'isOpen')) return { isOpen: false, periods: [] };
    const periods = readList(day, 'periods', 1, 10)
      .map(readOpeningPeriod)
      .sort((first, second) => first.startTime.localeCompare(second.startTime));
    if (
      periods.some(
        (period, index) =>
          index > 0 && period.startTime < periods[index - 1].endTime,
      )
    ) {
      throw new InvalidInputError('Periods of the same day must not overlap');
    }
    return { isOpen: true, periods };
  });
  if (!days.some(({ isOpen }) => isOpen))
    throw new InvalidInputError('The agency must be open at least one day');
  return { days };
}

function readAgency(fields: InputFields): Agency {
  const email = normalizeEmail(readTrimmedText(fields, 'email', 254));
  if (!email)
    throw new InvalidInputError('email must be a valid email address');
  const phoneNumber = normalizePhoneNumber(
    readTrimmedText(fields, 'phoneNumber', 30),
  );
  if (!phoneNumber)
    throw new InvalidInputError(
      'phoneNumber must be a valid French phone number',
    );
  return {
    name: readTrimmedText(fields, 'name', 100),
    slogan: readOptionalText(fields, 'slogan'),
    postalAddress: readOptionalText(fields, 'postalAddress', 300),
    serviceArea: readTrimmedText(fields, 'serviceArea'),
    phoneNumber: phoneNumber.replace(/(?<=\d)(?=(\d{2})+$)/g, ' '),
    email,
  };
}

function readAcceptedDocuments(fields: InputFields): AcceptedDocuments {
  const requestedFormats = readList(
    fields,
    'formats',
    1,
    DOCUMENT_FORMATS.length,
  );
  const formats = DOCUMENT_FORMATS.filter((format) =>
    requestedFormats.includes(format),
  );
  if (formats.length !== requestedFormats.length)
    throw new InvalidInputError(
      `formats must be distinct and among: ${DOCUMENT_FORMATS.join(', ')}`,
    );
  return {
    maximumSizeInMegabytes: readInteger(
      fields,
      'maximumSizeInMegabytes',
      1,
      50,
    ),
    formats,
  };
}

const readRetentionPeriod = (
  fields: InputFields,
  fieldName: keyof DataRetention,
) =>
  fields[fieldName] === null
    ? null
    : readInteger(fields, fieldName, 1, MAXIMUM_RETENTION_IN_MONTHS);

const describeTimeLimitChanges = (
  previousValue: TimeLimits,
  newValue: TimeLimits,
): string =>
  (Object.keys(TIME_LIMIT_LABELS) as (keyof TimeLimits)[])
    .filter((name) => previousValue[name] !== newValue[name])
    .map((name) => {
      const [label, unit] = TIME_LIMIT_LABELS[name];
      return `${label} ${previousValue[name]} → ${newValue[name]} ${unit}`;
    })
    .join(', ');

const createReasonsDefinition = (
  updateAction: string,
  reasons: string[],
): SettingDefinition<Reasons> => ({
  updateAction,
  defaultValue: { reasons },
  read: (fields) => ({ reasons: readDistinctLabels(fields, 'reasons', 1) }),
});

const WORKING_DAY = {
  isOpen: true,
  periods: [
    { startTime: '09:00', endTime: '12:00' },
    { startTime: '14:00', endTime: '17:00' },
  ],
};
const DAY_OFF = { isOpen: false, periods: [] };

/** Règles et valeurs d'origine de chaque réglage. */
export const SETTING_DEFINITIONS: {
  [Key in SettingKey]: SettingDefinition<SettingValues[Key]>;
} = {
  agency: {
    updateAction: "Coordonnées de l'agence modifiées",
    defaultValue: {
      name: 'RADIMF',
      slogan: 'Le bon chemin ensemble.',
      postalAddress: '',
      serviceArea: 'Poitiers · partout en France',
      phoneNumber: '06 58 00 79 28',
      email: 'radimf.conseils@outlook.com',
    },
    read: readAgency,
  },
  'opening-hours': {
    updateAction: "Horaires d'ouverture modifiés",
    defaultValue: {
      days: [
        WORKING_DAY,
        WORKING_DAY,
        WORKING_DAY,
        WORKING_DAY,
        WORKING_DAY,
        DAY_OFF,
        DAY_OFF,
      ],
    },
    read: readOpeningHours,
  },
  'time-limits': {
    updateAction: 'Délais modifiés',
    defaultValue: {
      bookingHorizonInMonths: 3,
      appointmentChangeDeadlineInHours: 24,
      documentReminderInDays: 7,
      uploadLinkLifetimeInDays: 7,
    },
    read: (fields) => ({
      bookingHorizonInMonths: readInteger(
        fields,
        'bookingHorizonInMonths',
        1,
        12,
      ),
      appointmentChangeDeadlineInHours: readInteger(
        fields,
        'appointmentChangeDeadlineInHours',
        1,
        168,
      ),
      documentReminderInDays: readInteger(
        fields,
        'documentReminderInDays',
        1,
        30,
      ),
      uploadLinkLifetimeInDays: readInteger(
        fields,
        'uploadLinkLifetimeInDays',
        1,
        30,
      ),
    }),
    describeChanges: describeTimeLimitChanges,
  },
  'accepted-documents': {
    updateAction: 'Documents acceptés modifiés',
    defaultValue: {
      maximumSizeInMegabytes: 10,
      formats: ['pdf', 'jpg', 'png'],
    },
    read: readAcceptedDocuments,
  },
  'data-retention': {
    updateAction: 'Durées de conservation modifiées',
    defaultValue: {
      closedCaseFilesInMonths: null,
      inactiveAccountsInMonths: null,
      activityLogInMonths: null,
    },
    read: (fields) => ({
      closedCaseFilesInMonths: readRetentionPeriod(
        fields,
        'closedCaseFilesInMonths',
      ),
      inactiveAccountsInMonths: readRetentionPeriod(
        fields,
        'inactiveAccountsInMonths',
      ),
      activityLogInMonths: readRetentionPeriod(fields, 'activityLogInMonths'),
    }),
  },
  'document-refusal-reasons': createReasonsDefinition(
    'Motifs de refus des pièces modifiés',
    [
      'Document illisible',
      'Document expiré',
      'Document incomplet (pages manquantes)',
      "Ce n'est pas le document demandé",
      'Le nom ne correspond pas au bénéficiaire',
      'Photo floue ou mal cadrée',
      "L'original est demandé",
    ],
  ),
  'blocked-slot-reasons': createReasonsDefinition(
    'Motifs de créneau bloqué modifiés',
    [
      "Réunion d'équipe",
      'Permanence extérieure',
      'Rendez-vous extérieur',
      'Formation',
      'Tâches administratives',
    ],
  ),
  'appointment-cancellation-reasons': createReasonsDefinition(
    "Motifs d'annulation modifiés",
    [
      'À la demande du bénéficiaire',
      'Bénéficiaire malade ou empêché',
      'Agent indisponible',
      'Démarche déjà réglée',
      "Fermeture exceptionnelle de l'agence",
    ],
  ),
};

export const isSettingKey = (key: string): key is SettingKey =>
  Object.hasOwn(SETTING_DEFINITIONS, key);
