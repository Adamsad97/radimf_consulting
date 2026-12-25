import { readTimePeriod } from '../availability/read-week-days.js';
import {
  readContactDetails,
  type ContactDetails,
} from '../user-accounts/read-contact-details.js';
import { createInputSchema } from '../validation/create-input-schema.js';
import {
  readChoice,
  readDate,
  readInteger,
  readOptionalText,
  readPagination,
  readTrimmedText,
  readUuid,
  type SortedPagination,
} from '../validation/readers.js';
import { WorkshopAttendance, type WorkshopSession } from './workshop.entity.js';

const SESSION_TABS = ['upcoming', 'past'] as const;
const REMINDER_RECIPIENTS = ['registered', 'waiting', 'everyone'] as const;
const PRIVATE_FIELDS = ['email', 'phoneNumber'] as const;

export type SessionDetails = Pick<
  WorkshopSession,
  | 'title'
  | 'description'
  | 'day'
  | 'startTime'
  | 'endTime'
  | 'location'
  | 'capacity'
  | 'facilitatorId'
>;
export type SessionSearch = SortedPagination & {
  tab: (typeof SESSION_TABS)[number];
};
export type SpecialNeeds = { specialNeeds: string };
export type Participant = ContactDetails & SpecialNeeds;
export type ParticipantReminder = {
  recipients: (typeof REMINDER_RECIPIENTS)[number];
  text: string;
};
export type ParticipantField = (typeof PRIVATE_FIELDS)[number];

const readSpecialNeeds = (fields: Record<string, unknown>): SpecialNeeds => ({
  specialNeeds: readOptionalText(fields, 'specialNeeds'),
});

/** Page publique : la prochaine session d'abord. */
export const upcomingPageSchema = createInputSchema<SortedPagination>(
  (fields) => ({
    ...readPagination(fields),
    order: fields.order === 'newest' ? 'DESC' : 'ASC',
  }),
);
/** La prochaine session d'abord ; pour les sessions passées, la dernière. */
export const sessionSearchSchema = createInputSchema<SessionSearch>(
  (fields) => {
    const tab = readChoice(fields, 'tab', SESSION_TABS);
    const order = fields.order
      ? readChoice(fields, 'order', ['newest', 'oldest'])
      : tab === 'past'
        ? 'newest'
        : 'oldest';
    return {
      ...readPagination(fields),
      tab,
      order: order === 'newest' ? 'DESC' : 'ASC',
    };
  },
);
export const sessionDetailsSchema = createInputSchema<SessionDetails>(
  (fields) => ({
    title: readTrimmedText(fields, 'title', 80),
    description: readOptionalText(fields, 'description', 250),
    day: readDate(fields, 'day'),
    ...readTimePeriod(fields),
    location: readTrimmedText(fields, 'location'),
    capacity: readInteger(fields, 'capacity', 1, 50),
    facilitatorId: readUuid(fields, 'facilitatorId'),
  }),
);
export const participantSchema = createInputSchema<Participant>((fields) => ({
  ...readContactDetails(fields),
  ...readSpecialNeeds(fields),
}));
export const specialNeedsSchema =
  createInputSchema<SpecialNeeds>(readSpecialNeeds);
export const attendanceSchema = createInputSchema<{
  attendance: WorkshopAttendance;
}>((fields) => ({
  attendance: readChoice(
    fields,
    'attendance',
    Object.values(WorkshopAttendance),
  ),
}));
export const participantReminderSchema = createInputSchema<ParticipantReminder>(
  (fields) => ({
    recipients: readChoice(fields, 'recipients', REMINDER_RECIPIENTS),
    text: readTrimmedText(fields, 'text', 500),
  }),
);
export const participantFieldSchema = createInputSchema<{
  field: ParticipantField;
}>((fields) => ({
  field: readChoice(fields, 'field', PRIVATE_FIELDS),
}));
