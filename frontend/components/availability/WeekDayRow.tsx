"use client";

import BoutonRetirer from "@/components/ui/BoutonRetirer";
import Interrupteur from "@/components/ui/Interrupteur";
import { formatPeriod, type TimePeriod, type WeekDay } from "@/lib/availability";

export type WeekDayLabels = { open: string; closed: string };

type Props = {
  dayName: string;
  day: WeekDay;
  labels: WeekDayLabels;
  onChange: (day: WeekDay) => void;
};

/** Pas de 15 minutes. */
const TIME_STEP_IN_SECONDS = 900;
const defaultPeriod: TimePeriod = { startTime: "09:00", endTime: "17:00" };
const addedPeriod: TimePeriod = { startTime: "14:00", endTime: "17:00" };

/** Une journée : travaillée (ou ouverte) ou non, et ses plages horaires. */
export default function WeekDayRow({ dayName, day, labels, onChange }: Props) {
  const changePeriods = (periods: TimePeriod[]) => onChange({ ...day, periods });
  const changePeriod = (changedIndex: number, changes: Partial<TimePeriod>) =>
    changePeriods(day.periods.map((period, index) => (index === changedIndex ? { ...period, ...changes } : period)));

  return (
    <div className="week-day">
      <Interrupteur libelle={<strong>{dayName}</strong>} actif={day.isOpen} etats={{ actif: labels.open, inactif: labels.closed }}
        onChange={(isOpen) => onChange({ isOpen, periods: isOpen && day.periods.length === 0 ? [defaultPeriod] : day.periods })} />

      {day.isOpen && (
        <ul className="time-periods">
          {day.periods.map((period, index) => (
            <li key={index} className="time-period">
              <label className="time-period-field">
                De
                <input type="time" step={TIME_STEP_IN_SECONDS} value={period.startTime} onChange={(event) => changePeriod(index, { startTime: event.target.value })} />
              </label>
              <label className="time-period-field">
                à
                <input type="time" step={TIME_STEP_IN_SECONDS} value={period.endTime} onChange={(event) => changePeriod(index, { endTime: event.target.value })} />
              </label>
              <BoutonRetirer description={`la plage ${formatPeriod(period)} du ${dayName.toLowerCase()}`}
                onClick={() => changePeriods(day.periods.filter((_, periodIndex) => periodIndex !== index))} />
            </li>
          ))}
          <li>
            <button type="button" className="file-action" onClick={() => changePeriods([...day.periods, addedPeriod])}>
              + Ajouter une plage
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
