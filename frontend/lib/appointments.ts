import { formatLongDay, formatTime } from "@/lib/format-date-time";
import type { PersonName } from "@/lib/person";

/** Jour et heure de l'agence : « 2027-01-05 » et « 09:30 ». */
export type SlotChoice = { day: string; startTime: string };
export type DaySlots = { day: string; slots: { startTime: string; isAvailable: boolean }[] };
/** Agent dont on cherche les créneaux, pour un rendez-vous à déplacer ou pour une prestation. */
export type AgentSlotSearch = { agentId: string } & ({ appointmentId: string } | { serviceOfferingId: string });
/** Créneau et durée, pour comparer deux rendez-vous. */
export type OccupiedPeriod = SlotChoice & { durationInMinutes: number };

export type ServiceOffering = { id: string; title: string; durationInMinutes: number };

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

export const isSameSlot = (first: SlotChoice, second: SlotChoice) => first.day === second.day && first.startTime === second.startTime;

/** « mardi 5 janvier 2027 à 9 h 30 ». */
export const describeSlot = ({ day, startTime }: SlotChoice) => `${formatLongDay(day)} à ${formatTime(startTime)}`;
