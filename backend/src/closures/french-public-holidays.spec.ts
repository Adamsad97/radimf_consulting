import { listFrenchPublicHolidays } from './french-public-holidays.js';

describe('listFrenchPublicHolidays', () => {
  it.each([
    [2024, '2024-04-01', '2024-05-09', '2024-05-20'],
    [2026, '2026-04-06', '2026-05-14', '2026-05-25'],
    [2027, '2027-03-29', '2027-05-06', '2027-05-17'],
    [2038, '2038-04-26', '2038-06-03', '2038-06-14'],
  ])(
    'finds the days depending on Easter in %i',
    (year, easterMonday, ascension, whitMonday) => {
      const holidays = listFrenchPublicHolidays(year);
      const findDate = (name: string) =>
        holidays.find((holiday) => holiday.name === name)?.date;
      expect(holidays).toHaveLength(11);
      expect([
        findDate('Lundi de Pâques'),
        findDate('Ascension'),
        findDate('Lundi de Pentecôte'),
      ]).toEqual([easterMonday, ascension, whitMonday]);
    },
  );
});
