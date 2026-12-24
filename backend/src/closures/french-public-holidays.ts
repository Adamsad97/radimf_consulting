type PublicHoliday = { date: string; name: string };

const toDateText = (year: number, month: number, day: number): string =>
  new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);

/** Dimanche de Pâques (algorithme de Meeus / Jones / Butcher). */
function findEasterSunday(year: number): { month: number; day: number } {
  const lunarCyclePosition = year % 19;
  const century = Math.floor(year / 100);
  const yearOfCentury = year % 100;
  const lunarCorrection = Math.floor(
    (century - Math.floor((century + 8) / 25) + 1) / 3,
  );
  const epact =
    (19 * lunarCyclePosition +
      century -
      Math.floor(century / 4) -
      lunarCorrection +
      15) %
    30;
  const daysToSunday =
    (32 +
      2 * (century % 4) +
      2 * Math.floor(yearOfCentury / 4) -
      epact -
      (yearOfCentury % 4)) %
    7;
  const finalCorrection = Math.floor(
    (lunarCyclePosition + 11 * epact + 22 * daysToSunday) / 451,
  );
  const dayCount = epact + daysToSunday - 7 * finalCorrection + 114;
  return { month: Math.floor(dayCount / 31), day: (dayCount % 31) + 1 };
}

/** Les 11 jours fériés de France métropolitaine. */
export function listFrenchPublicHolidays(year: number): PublicHoliday[] {
  const easterSunday = findEasterSunday(year);
  const daysAfterEaster = (dayCount: number) =>
    toDateText(year, easterSunday.month, easterSunday.day + dayCount);
  return [
    { date: toDateText(year, 1, 1), name: "Jour de l'an" },
    { date: daysAfterEaster(1), name: 'Lundi de Pâques' },
    { date: toDateText(year, 5, 1), name: 'Fête du Travail' },
    { date: toDateText(year, 5, 8), name: 'Victoire 1945' },
    { date: daysAfterEaster(39), name: 'Ascension' },
    { date: daysAfterEaster(50), name: 'Lundi de Pentecôte' },
    { date: toDateText(year, 7, 14), name: 'Fête nationale' },
    { date: toDateText(year, 8, 15), name: 'Assomption' },
    { date: toDateText(year, 11, 1), name: 'Toussaint' },
    { date: toDateText(year, 11, 11), name: 'Armistice 1918' },
    { date: toDateText(year, 12, 25), name: 'Noël' },
  ];
}
