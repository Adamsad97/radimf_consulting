import { InvalidInputError } from '../validation/create-input-schema.js';
import {
  readBoolean,
  readList,
  readTime,
  toInputFields,
  type InputFields,
} from '../validation/readers.js';
import type { TimePeriod, WeekDay } from './time-periods.js';

export function readTimePeriod(fields: InputFields): TimePeriod {
  const period = {
    startTime: readTime(fields, 'startTime'),
    endTime: readTime(fields, 'endTime'),
  };
  if (period.endTime <= period.startTime)
    throw new InvalidInputError('A period must end after it starts');
  return period;
}

/** Horaires d'ouverture de l'agence, ou semaine type d'un agent : 7 jours, du lundi au dimanche. */
export const readWeekDays = (fields: InputFields): WeekDay[] =>
  readList(fields, 'days', 7, 7).map((value) => {
    const day = toInputFields(value);
    if (!readBoolean(day, 'isOpen')) return { isOpen: false, periods: [] };
    const periods = readList(day, 'periods', 1, 10)
      .map((period) => readTimePeriod(toInputFields(period)))
      .sort((first, second) => first.startTime.localeCompare(second.startTime));
    if (
      periods.some(
        (period, index) =>
          index > 0 && period.startTime < periods[index - 1].endTime,
      )
    )
      throw new InvalidInputError('Periods of the same day must not overlap');
    return { isOpen: true, periods };
  });
