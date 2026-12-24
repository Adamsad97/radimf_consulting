/** Heure de l'agence : « 2027-01-05 09:30 ». Ce format se compare directement, comme du texte. */
const parisDateTimeFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Paris',
  dateStyle: 'short',
  timeStyle: 'short',
});
const longDayFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'UTC',
  dateStyle: 'full',
});

const toUtcDate = (day: string): Date => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date): string => date.toISOString().slice(0, 10);

export const toParisDateTime = (date: Date): string =>
  parisDateTimeFormat.format(date);
export const getParisToday = (): string =>
  toParisDateTime(new Date()).slice(0, 10);

export function addDays(day: string, dayCount: number): string {
  const date = toUtcDate(day);
  date.setUTCDate(date.getUTCDate() + dayCount);
  return toDay(date);
}

export function addMonths(day: string, monthCount: number): string {
  const date = toUtcDate(day);
  date.setUTCMonth(date.getUTCMonth() + monthCount);
  return toDay(date);
}

/** 0 pour lundi, 6 pour dimanche. */
export const getWeekdayIndex = (day: string): number =>
  (toUtcDate(day).getUTCDay() + 6) % 7;

export function listDays(firstDay: string, lastDay: string): string[] {
  const days: string[] = [];
  for (let day = firstDay; day <= lastDay; day = addDays(day, 1))
    days.push(day);
  return days;
}

/** « mardi 5 janvier 2027 ». */
export const formatLongDay = (day: string): string =>
  longDayFormat.format(toUtcDate(day));
/** « 09:30 » → « 9 h 30 ». */
export const formatTime = (time: string): string =>
  `${Number(time.slice(0, 2))} h ${time.slice(3)}`;
