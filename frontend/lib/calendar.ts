/** Mois au format « 2027-01 » et jours au format « 2027-01-31 », comme dans l'API : aucun décalage dû au fuseau. */

const parisDayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" });
const monthFormat = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
const parisDateTimeFormat = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" });
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export const getToday = () => parisDayFormat.format(new Date());
/** Heure de l'agence, « 2027-01-05 09:30 » : ce format se compare directement, comme du texte. `hoursAhead` : dans combien d'heures. */
export const getCurrentDateTime = (hoursAhead = 0) => parisDateTimeFormat.format(new Date(Date.now() + hoursAhead * 60 * 60 * 1000));

/** `dayCount` : 7 pour la semaine suivante, -7 pour la précédente. */
export const shiftDay = (day: string, dayCount: number) =>
  new Date(new Date(`${day}T00:00:00Z`).getTime() + dayCount * DAY_IN_MILLISECONDS).toISOString().slice(0, 10);
/** Lundi de la semaine d'un jour. */
export const getMonday = (day: string) => shiftDay(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
/** Les 7 jours d'une semaine, du lundi au dimanche. */
export const getWeekDays = (monday: string) => Array.from({ length: 7 }, (_, index) => shiftDay(monday, index));

export const weekdayLabels = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

const getFirstDay = (month: string) => new Date(`${month}-01T00:00:00Z`);

/** Mois de demain : premier jour où l'on peut prendre rendez-vous. */
export const getFirstBookingMonth = () => parisDayFormat.format(new Date(Date.now() + DAY_IN_MILLISECONDS)).slice(0, 7);

/** `monthCount` : 1 pour le mois suivant, -1 pour le précédent. */
export function shiftMonth(month: string, monthCount: number): string {
  const date = getFirstDay(month);
  date.setUTCMonth(date.getUTCMonth() + monthCount);
  return date.toISOString().slice(0, 7);
}

export function getMonthDays(month: string): string[] {
  const dayCount = (getFirstDay(shiftMonth(month, 1)).getTime() - getFirstDay(month).getTime()) / DAY_IN_MILLISECONDS;
  return Array.from({ length: dayCount }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`);
}

/** Cases vides avant le 1er du mois, la semaine commençant le lundi. */
export const countEmptyCells = (month: string) => (getFirstDay(month).getUTCDay() + 6) % 7;

/** « janvier 2027 ». */
export const formatMonth = (month: string) => monthFormat.format(getFirstDay(month));
