import { getCurrentDateTime } from "@/lib/calendar";
import { formatLongDay, formatTime } from "@/lib/format-date-time";
import type { PersonName } from "@/lib/person";

/** Jour et heure de l'agence : « 2027-01-05 » et « 09:30 ». */
export type SlotChoice = { day: string; startTime: string };
export type DaySlots = { day: string; slots: { startTime: string; isAvailable: boolean }[] };
/** Agent dont on cherche les créneaux, pour un rendez-vous à déplacer ou pour une prestation. */
export type AgentSlotSearch = { agentId: string } & ({ appointmentId: string } | { serviceOfferingId: string });
/** Site public : tous agents confondus, pour une prestation. Espace bénéficiaire : pour déplacer l'un de ses rendez-vous. */
export type SlotSearch = AgentSlotSearch | { serviceOfferingId: string } | { ownAppointmentId: string };
/** Créneau et durée, pour comparer deux rendez-vous. */
export type OccupiedPeriod = SlotChoice & { durationInMinutes: number };

/** `priceInCents` : null si la prestation est gratuite. */
export type ServiceOffering = { id: string; title: string; durationInMinutes: number; priceInCents: number | null; description: string; isBookableOnline: boolean };

export type Agent = PersonName & { id: string };
export type Attendance = "completed" | "absent";
export type AppointmentStatus = "confirmed" | "cancelled" | Attendance;
export const appointmentStatusLabels: Record<AppointmentStatus, string> = {
  confirmed: "Confirmé", completed: "Effectué", absent: "Absent", cancelled: "Annulé",
};

/** Rendez-vous vu par le personnel ; les coordonnées sont masquées pour l'administrateur. */
export type Appointment = SlotChoice & {
  id: string;
  endTime: string;
  status: AppointmentStatus;
  /** Précisions données à la réservation. */
  notes: string;
  cancellationReason: string | null;
  serviceOffering: { title: string };
  agent: Agent;
  beneficiary: PersonName & { id: string; email: string | null; phoneNumber: string | null; hasAccount: boolean };
  latestCaseFileReference: string | null;
};
/** Rendez-vous de la personne connectée. */
export type MyAppointment = SlotChoice & { id: string; endTime: string; status: AppointmentStatus; serviceOffering: { title: string } };
/** Réservation en ligne : l'API choisit l'agent. */
export type OnlineBooking = SlotChoice & { serviceOfferingId: string; notes: string };
/** Rendez-vous à programmer : chez l'agent connecté, ou chez un collègue s'il en a la permission. */
export type NewAppointment = SlotChoice & { beneficiaryId: string; serviceOfferingId: string; agentId: string };

/** Rendez-vous à venir d'une personne à confier à un autre agent. */
export type TransferableAppointment = SlotChoice & {
  id: string;
  endTime: string;
  serviceOffering: { title: string };
  beneficiary: PersonName & { id: string };
  /** Le nouvel agent est libre au même moment. */
  isSlotFree: boolean;
};

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};
export const getDurationInMinutes = ({ startTime, endTime }: { startTime: string; endTime: string }) => toMinutes(endTime) - toMinutes(startTime);

export function doPeriodsOverlap(first: OccupiedPeriod, second: OccupiedPeriod): boolean {
  const [firstStart, secondStart] = [toMinutes(first.startTime), toMinutes(second.startTime)];
  return first.day === second.day && firstStart < secondStart + second.durationInMinutes && secondStart < firstStart + first.durationInMinutes;
}

export const hasStarted = ({ day, startTime }: SlotChoice) => `${day} ${startTime}` <= getCurrentDateTime();
/** Le délai pour modifier ou annuler en ligne, réglé par l'administrateur, est dépassé. */
export const isTooLateToChange = ({ day, startTime }: SlotChoice, deadlineInHours: number) => `${day} ${startTime}` < getCurrentDateTime(deadlineInHours);

export const isSameSlot = (first: SlotChoice, second: SlotChoice) => first.day === second.day && first.startTime === second.startTime;

/** « mardi 5 janvier 2027 à 9 h 30 ». */
export const describeSlot = ({ day, startTime }: SlotChoice) => `${formatLongDay(day)} à ${formatTime(startTime)}`;
