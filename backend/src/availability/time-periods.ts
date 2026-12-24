/** Heures au format « HH:MM » : elles se comparent directement. */
export type TimePeriod = { startTime: string; endTime: string };
/** Un élément par jour, du lundi au dimanche. */
export type WeekDay = { isOpen: boolean; periods: TimePeriod[] };
export type Slot = { startTime: string; isAvailable: boolean };

const MINUTES_IN_DAY = 24 * 60;
const toMinutes = (time: string): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const toTime = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** null si la fin dépasse minuit. */
export function createPeriod(
  startTime: string,
  durationInMinutes: number,
): TimePeriod | null {
  const endMinutes = toMinutes(startTime) + durationInMinutes;
  return endMinutes < MINUTES_IN_DAY
    ? { startTime, endTime: toTime(endMinutes) }
    : null;
}

export const getDurationInMinutes = ({
  startTime,
  endTime,
}: TimePeriod): number => toMinutes(endTime) - toMinutes(startTime);

export const doPeriodsOverlap = (
  first: TimePeriod,
  second: TimePeriod,
): boolean =>
  first.startTime < second.endTime && second.startTime < first.endTime;

export const isWithinPeriods = (
  { startTime, endTime }: TimePeriod,
  periods: TimePeriod[],
): boolean =>
  periods.some(
    (period) => period.startTime <= startTime && endTime <= period.endTime,
  );

/** Moments communs aux deux listes. */
export const intersectPeriods = (
  firstPeriods: TimePeriod[],
  secondPeriods: TimePeriod[],
): TimePeriod[] =>
  firstPeriods.flatMap((first) =>
    secondPeriods
      .filter((second) => doPeriodsOverlap(first, second))
      .map((second) => ({
        startTime:
          first.startTime > second.startTime
            ? first.startTime
            : second.startTime,
        endTime:
          first.endTime < second.endTime ? first.endTime : second.endTime,
      })),
  );

/** Découpe chaque plage en rendez-vous qui se suivent. */
export function splitIntoAppointments(
  periods: TimePeriod[],
  durationInMinutes: number,
): TimePeriod[] {
  return periods.flatMap((period) => {
    const appointments: TimePeriod[] = [];
    let next = createPeriod(period.startTime, durationInMinutes);
    while (next && next.endTime <= period.endTime) {
      appointments.push(next);
      next = createPeriod(next.endTime, durationInMinutes);
    }
    return appointments;
  });
}
