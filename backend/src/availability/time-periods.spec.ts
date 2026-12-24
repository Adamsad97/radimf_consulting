import {
  addDays,
  addMonths,
  getWeekdayIndex,
  listDays,
  toParisDateTime,
} from '../date-time/paris-time.js';
import {
  createPeriod,
  intersectPeriods,
  isWithinPeriods,
  splitIntoAppointments,
} from './time-periods.js';

const period = (startTime: string, endTime: string) => ({ startTime, endTime });

describe('Time periods', () => {
  it('splits a period into appointments, without a truncated last one', () => {
    const startTimes = splitIntoAppointments(
      [period('09:00', '11:45'), period('14:00', '14:30')],
      60,
    ).map(({ startTime }) => startTime);
    expect(startTimes).toEqual(['09:00', '10:00']);
  });

  it('keeps only the common moments', () => {
    expect(
      intersectPeriods(
        [period('08:00', '12:30'), period('13:00', '18:00')],
        [period('09:00', '12:00'), period('14:00', '19:00')],
      ),
    ).toEqual([period('09:00', '12:00'), period('14:00', '18:00')]);
    expect(
      intersectPeriods([period('08:00', '09:00')], [period('09:00', '12:00')]),
    ).toEqual([]);
  });

  it('refuses an appointment that goes past the period or past midnight', () => {
    expect(
      isWithinPeriods(period('11:30', '12:30'), [period('09:00', '12:00')]),
    ).toBe(false);
    expect(createPeriod('23:30', 60)).toBeNull();
  });
});

describe('Paris time', () => {
  it('follows summer and winter time', () => {
    expect(toParisDateTime(new Date('2027-01-05T23:30:00Z'))).toBe(
      '2027-01-06 00:30',
    );
    expect(toParisDateTime(new Date('2027-07-05T08:30:00Z'))).toBe(
      '2027-07-05 10:30',
    );
  });

  it('counts days across a clock change and a year end', () => {
    expect(listDays('2027-03-27', '2027-03-29')).toEqual([
      '2027-03-27',
      '2027-03-28',
      '2027-03-29',
    ]);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2026-12-24', 3)).toBe('2027-03-24');
    expect([
      getWeekdayIndex('2027-01-04'),
      getWeekdayIndex('2027-01-03'),
    ]).toEqual([0, 6]);
  });
});
