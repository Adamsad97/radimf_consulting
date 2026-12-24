"use client";

import { useEffect, useState } from "react";
import { fetchAgentSlots } from "@/app/actions/appointments";
import Message from "@/components/ui/Message";
import { doPeriodsOverlap, isSameSlot, type AgentSlotSearch, type DaySlots, type OccupiedPeriod, type SlotChoice } from "@/lib/appointments";
import { countEmptyCells, formatMonth, getFirstBookingMonth, getMonthDays, shiftMonth, weekdayLabels } from "@/lib/calendar";
import { formatLongDay, formatTime } from "@/lib/format-date-time";

type Props = {
  search: AgentSlotSearch;
  agentName: string;
  durationInMinutes: number;
  chosenSlot: SlotChoice | null;
  /** Créneaux déjà choisis chez cet agent, pas encore enregistrés : ils ne sont plus proposés. */
  reservedPeriods: OccupiedPeriod[];
  /** Un clic sur un créneau libre le retient aussitôt (utile au téléphone avec le bénéficiaire). */
  onChoose: (slot: SlotChoice) => void;
};

/** Calendrier des créneaux libres d'un agent, lus dans l'API mois par mois. */
export default function AgentSlotPicker({ search, agentName, durationInMinutes, chosenSlot, reservedPeriods, onChoose }: Props) {
  const [firstMonth] = useState(getFirstBookingMonth);
  const [month, setMonth] = useState(chosenSlot?.day.slice(0, 7) ?? firstMonth);
  const [selectedDay, setSelectedDay] = useState(chosenSlot?.day ?? null);
  const [slotsByMonth, setSlotsByMonth] = useState<Record<string, DaySlots[]>>({});
  const [error, setError] = useState<string | null>(null);
  const searchText = JSON.stringify(search);
  const days = getMonthDays(month);
  const lastDay = days[days.length - 1];

  useEffect(() => {
    let isOutdated = false;
    fetchAgentSlots(JSON.parse(searchText), `${month}-01`, lastDay).then((result) => {
      if (isOutdated) return;
      setError(result.error);
      if (result.error === null) setSlotsByMonth((previousSlots) => ({ ...previousSlots, [month]: result.data }));
    });
    return () => { isOutdated = true; };
  }, [searchText, month, lastDay]);

  const isAvailable = (slot: SlotChoice) => !reservedPeriods.some((period) => doPeriodsOverlap(period, { ...slot, durationInMinutes }));
  const findSlots = (day: string) =>
    (slotsByMonth[day.slice(0, 7)]?.find((daySlots) => daySlots.day === day)?.slots ?? [])
      .map((slot) => ({ ...slot, isAvailable: slot.isAvailable && isAvailable({ day, startTime: slot.startTime }) }));
  // L'API s'arrête au dernier jour réservable : un mois incomplet est le dernier.
  const isLastMonth = slotsByMonth[month] !== undefined && !slotsByMonth[month].some(({ day }) => day === lastDay);

  return (
    <div className="agent-slots">
      <p className="hint">Créneaux libres de {agentName} (les créneaux barrés sont déjà pris) :</p>
      {error && <Message type="alerte">{error}</Message>}
      <div className="picker">
        <div className="calendar" aria-busy={!slotsByMonth[month] && !error}>
          <div className="calendar-head">
            <button type="button" className="calendar-nav" aria-label="Mois précédent" disabled={month <= firstMonth} onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
            <span className="calendar-title" aria-live="polite">{formatMonth(month)}</span>
            <button type="button" className="calendar-nav" aria-label="Mois suivant" disabled={isLastMonth} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
          </div>
          <div className="calendar-grid">
            {weekdayLabels.map((label) => <span key={label} className="calendar-weekday">{label}</span>)}
            {Array.from({ length: countEmptyCells(month) }, (_, index) => <span key={index} />)}
            {days.map((day) => (
              <button key={day} type="button" className={day === selectedDay ? "calendar-day calendar-day-selected" : "calendar-day"}
                aria-label={formatLongDay(day)} aria-pressed={day === selectedDay} disabled={!findSlots(day).some((slot) => slot.isAvailable)}
                onClick={() => setSelectedDay(day)}>
                {Number(day.slice(8))}
              </button>
            ))}
          </div>
        </div>
        <div>
          {selectedDay ? (
            <>
              <p className="slots-title">{formatLongDay(selectedDay)}</p>
              <div className="slots">
                {findSlots(selectedDay).map((slot) => {
                  const choice = { day: selectedDay, startTime: slot.startTime };
                  const isChosen = chosenSlot !== null && isSameSlot(chosenSlot, choice);
                  return (
                    <button key={slot.startTime} type="button" className={isChosen ? "slot slot-selected" : "slot"} disabled={!slot.isAvailable}
                      aria-pressed={isChosen} onClick={() => onChoose(choice)}>
                      {formatTime(slot.startTime)}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="hint">Choisissez un jour pour voir les créneaux disponibles.</p>
          )}
        </div>
      </div>
    </div>
  );
}
