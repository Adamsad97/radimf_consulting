import { majuscule } from "@/lib/texte";

/** Dates de l'API (UTC) affichées à l'heure de l'agence, quel que soit le fuseau du serveur ou du visiteur. */
const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const timeFormat = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** « 2 décembre 2026 ». */
export const formatDate = (isoDate: string) => dateFormat.format(new Date(isoDate));

/** Jour de l'API, « 2026-12-02 » → « 2 décembre 2026 » : à midi, il ne change pas avec le fuseau. */
const toNoon = (day: string) => new Date(`${day}T12:00:00Z`);
export const formatDay = (day: string) => dateFormat.format(toNoon(day));

const weekdayFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
/** « mercredi 2 décembre 2026 ». */
export const formatLongDay = (day: string) => weekdayFormat.format(toNoon(day));
/** « 09:00 » → « 9 h 00 ». */
export const formatTime = (time: string) => `${Number(time.slice(0, 2))}\u00a0h\u00a0${time.slice(3, 5)}`;
/** « 14:30:00 » → « 14 h 30 », et « 14:00:00 » → « 14 h ». */
const formatHour = (time: string) => {
  const [hours, minutes] = time.split(":");
  return `${Number(hours)}\u00a0h${minutes === "00" ? "" : `\u00a0${minutes}`}`;
};
/** « Mercredi 2 décembre 2026 · 14 h – 16 h ». */
export const formatTimeSlot = ({ day, startTime, endTime }: { day: string; startTime: string; endTime: string }) =>
  `${majuscule(formatLongDay(day))} · ${formatHour(startTime)} – ${formatHour(endTime)}`;

/** « 2 décembre 2026 à 10:40 ». */
export const formatDateTime = (isoDate: string) => `${formatDate(isoDate)} à ${timeFormat.format(new Date(isoDate))}`;
