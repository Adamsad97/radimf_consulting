import { addDays } from '../date-time/paris-time.js';
import {
  readBeneficiaryDetails,
  type BeneficiaryDetails,
} from '../user-accounts/read-contact-details.js';
import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';
import {
  readDate,
  readDayRange,
  readList,
  readOptionalText,
  readOptionalUuid,
  readTime,
  readTrimmedText,
  readUuid,
  toInputFields,
  type InputFields,
} from '../validation/readers.js';
import type { DayRange } from '../availability/availability.service.js';
import { AppointmentStatus } from './appointment.entity.js';

const MAXIMUM_RANGE_IN_DAYS = 62;
const MAXIMUM_NOTES_LENGTH = 2000;
const MAXIMUM_REASSIGNED_ITEMS = 500;

export type SlotChoice = { day: string; startTime: string };
export type OnlineBooking = SlotChoice & {
  serviceOfferingId: string;
  notes: string;
};
export type VisitorBooking = OnlineBooking & {
  details: BeneficiaryDetails & { email: string };
};
/** `agentId` absent : l'agent connecté. */
export type StaffBooking = OnlineBooking & {
  beneficiaryId: string;
  agentId?: string;
};
export type SlotSearch = DayRange & { serviceOfferingId: string };
/** `appointmentId` : rendez-vous à déplacer ; sa durée et son créneau actuel sont pris en compte. */
export type StaffSlotSearch = DayRange & { agentId?: string } & (
    { serviceOfferingId: string } | { appointmentId: string }
  );
/** Sans créneau, le rendez-vous garde le sien. */
export type AppointmentReassignment = { agentId: string; slot?: SlotChoice };
export type TransferPreview = { beneficiaryIds: string[]; agentId: string };
export type NewAppointment = SlotChoice & {
  beneficiaryId: string;
  serviceOfferingId: string;
};
/** `newAppointments` : premiers rendez-vous des personnes confiées avec leur nouvel agent. */
export type Reassignment = TransferPreview & {
  transfers: { appointmentId: string; slot?: SlotChoice }[];
  newAppointments: NewAppointment[];
};
export type Attendance = AppointmentStatus.Completed | AppointmentStatus.Absent;

const readLimitedRange = (fields: InputFields): DayRange => {
  const range = readDayRange(fields);
  if (range.lastDay > addDays(range.firstDay, MAXIMUM_RANGE_IN_DAYS))
    throw new InvalidInputError(
      `The period must not exceed ${MAXIMUM_RANGE_IN_DAYS} days`,
    );
  return range;
};
const readSlotChoice = (fields: InputFields): SlotChoice => ({
  day: readDate(fields, 'day'),
  startTime: readTime(fields, 'startTime'),
});
const readOptionalSlotChoice = (fields: InputFields): SlotChoice | undefined =>
  fields.day || fields.startTime ? readSlotChoice(fields) : undefined;
const readOnlineBooking = (fields: InputFields): OnlineBooking => ({
  ...readSlotChoice(fields),
  serviceOfferingId: readUuid(fields, 'serviceOfferingId'),
  notes: readOptionalText(fields, 'notes', MAXIMUM_NOTES_LENGTH),
});
const readTransferPreview = (fields: InputFields): TransferPreview => ({
  beneficiaryIds: [
    ...new Set(
      readList(fields, 'beneficiaryIds', 1, MAXIMUM_REASSIGNED_ITEMS).map(
        (beneficiaryId) =>
          readUuid({ beneficiaryIds: beneficiaryId }, 'beneficiaryIds'),
      ),
    ),
  ],
  agentId: readUuid(fields, 'agentId'),
});

export const slotSearchSchema = createInputSchema<SlotSearch>((fields) => ({
  ...readLimitedRange(fields),
  serviceOfferingId: readUuid(fields, 'serviceOfferingId'),
}));
export const staffSlotSearchSchema = createInputSchema<StaffSlotSearch>(
  (fields) => ({
    ...readLimitedRange(fields),
    agentId: readOptionalUuid(fields, 'agentId'),
    ...(fields.appointmentId
      ? { appointmentId: readUuid(fields, 'appointmentId') }
      : { serviceOfferingId: readUuid(fields, 'serviceOfferingId') }),
  }),
);
export const dayRangeSchema = createInputSchema<DayRange>(readLimitedRange);
export const agendaSchema = createInputSchema<DayRange & { agentId?: string }>(
  (fields) => ({
    ...readLimitedRange(fields),
    agentId: readOptionalUuid(fields, 'agentId'),
  }),
);
export const onlineBookingSchema =
  createInputSchema<OnlineBooking>(readOnlineBooking);
export const visitorBookingSchema = createInputSchema<VisitorBooking>(
  (fields) => {
    const { email, ...details } = readBeneficiaryDetails(fields);
    if (!email) throw new InvalidInputError('email is required');
    return { ...readOnlineBooking(fields), details: { ...details, email } };
  },
);
export const staffBookingSchema = createInputSchema<StaffBooking>((fields) => ({
  ...readOnlineBooking(fields),
  beneficiaryId: readUuid(fields, 'beneficiaryId'),
  agentId: readOptionalUuid(fields, 'agentId'),
}));
export const slotChoiceSchema = createInputSchema<SlotChoice>(readSlotChoice);
export const appointmentReassignmentSchema =
  createInputSchema<AppointmentReassignment>((fields) => ({
    agentId: readUuid(fields, 'agentId'),
    slot: readOptionalSlotChoice(fields),
  }));
export const staffCancellationSchema = createInputSchema<{ reason: string }>(
  (fields) => ({ reason: readTrimmedText(fields, 'reason') }),
);
export const onlineCancellationSchema = createInputSchema<{ reason: string }>(
  (fields) => ({ reason: readOptionalText(fields, 'reason') }),
);
export const attendanceSchema = createInputSchema<{ status: Attendance }>(
  ({ status }) => {
    if (
      status !== AppointmentStatus.Completed &&
      status !== AppointmentStatus.Absent
    )
      throw new InvalidInputError('status must be "completed" or "absent"');
    return { status };
  },
);
export const transferPreviewSchema =
  createInputSchema<TransferPreview>(readTransferPreview);
export const reassignmentSchema = createInputSchema<Reassignment>((fields) => {
  const target = readTransferPreview(fields);
  return {
    ...target,
    transfers: readList(fields, 'transfers', 0, MAXIMUM_REASSIGNED_ITEMS).map(
      (value) => {
        const transfer = toInputFields(value);
        return {
          appointmentId: readUuid(transfer, 'appointmentId'),
          slot: readOptionalSlotChoice(transfer),
        };
      },
    ),
    newAppointments: readList(
      fields,
      'newAppointments',
      0,
      MAXIMUM_REASSIGNED_ITEMS,
    ).map((value) => {
      const appointment = toInputFields(value);
      const beneficiaryId = readUuid(appointment, 'beneficiaryId');
      if (!target.beneficiaryIds.includes(beneficiaryId))
        throw new InvalidInputError(
          'newAppointments must be for reassigned beneficiaries',
        );
      return {
        ...readSlotChoice(appointment),
        beneficiaryId,
        serviceOfferingId: readUuid(appointment, 'serviceOfferingId'),
      };
    }),
  };
});
