import { formatTime } from "@/lib/format-date-time";

/** Heures au format « 09:30 », comme dans l'API : elles se comparent directement. */
export type TimePeriod = { startTime: string; endTime: string };
/** Un élément par jour, du lundi au dimanche. */
export type WeekDay = { isOpen: boolean; periods: TimePeriod[] };

export type NewBlockedSlot = TimePeriod & { day: string; reason: string };
export type BlockedSlot = NewBlockedSlot & { id: string };
export type NewAbsence = { firstDay: string; lastDay: string; reason: string };
export type Absence = NewAbsence & { id: string };
export type Availability = { days: WeekDay[]; absences: Absence[]; blockedSlots: BlockedSlot[] };

export const absenceReasons = ["Congés", "Formation", "Arrêt maladie"];
export const weekdayNames = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

/** « 9 h 00 – 12 h 00 ». */
export const formatPeriod = ({ startTime, endTime }: TimePeriod) => `${formatTime(startTime)} – ${formatTime(endTime)}`;

/** Erreurs d'une semaine : journée sans plage, heure manquante, plage inversée, chevauchement. */
export const findWeekErrors = (days: WeekDay[], openLabel: string): string[] =>
  days.flatMap(({ isOpen, periods }, index) => {
    if (!isOpen) return [];
    const dayName = weekdayNames[index];
    if (periods.length === 0) return [`${dayName} : ajoutez au moins une plage ou désactivez « ${openLabel} ».`];
    if (periods.some(({ startTime, endTime }) => !startTime || !endTime)) return [`${dayName} : indiquez le début et la fin de chaque plage.`];
    const reversedPeriods = periods.filter(({ startTime, endTime }) => endTime <= startTime);
    if (reversedPeriods.length > 0) return reversedPeriods.map((period) => `${dayName} : la plage ${formatPeriod(period)} se termine avant de commencer.`);
    const sortedPeriods = [...periods].sort((first, second) => first.startTime.localeCompare(second.startTime));
    return sortedPeriods.some((period, position) => position > 0 && period.startTime < sortedPeriods[position - 1].endTime)
      ? [`${dayName} : des plages se chevauchent.`]
      : [];
  });
