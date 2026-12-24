import { addDays, toParisDateTime } from '../date-time/paris-time.js';

/** Pas de message automatique la nuit : si le serveur redémarre tard, on attend le lendemain. */
const FIRST_TIME = '10:00';
const LAST_TIME = '20:00';

export function isSendingTime(now: Date): boolean {
  const time = toParisDateTime(now).slice(11);
  return FIRST_TIME <= time && time < LAST_TIME;
}

/** Faux dès que les rappels de la veille sont partis : le message de confirmation suffit alors. */
export const isReminderAhead = (day: string): boolean =>
  toParisDateTime(new Date()) < `${addDays(day, -1)} ${FIRST_TIME}`;
