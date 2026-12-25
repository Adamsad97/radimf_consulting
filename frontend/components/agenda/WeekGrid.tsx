import type { CSSProperties } from "react";
import AgendaAppointment from "@/components/agenda/AgendaAppointment";
import type { Appointment } from "@/lib/appointments";
import { formatShortDay, formatShortWeekday } from "@/lib/format-date-time";

type Props = {
  /** Jours affichés : ouverts, travaillés par l'agent, ou portant un rendez-vous. */
  days: string[];
  today: string;
  /** Triés par heure ; null pendant la lecture de la semaine. */
  appointments: Appointment[] | null;
  onOpen: (appointment: Appointment) => void;
};

/** Grille de la semaine : une colonne par jour, séparées par de fins filets. Seul le nombre de colonnes est fixé en ligne. */
export default function WeekGrid({ days, today, appointments, onOpen }: Props) {
  return (
    <div className="agenda-grid" aria-busy={appointments === null} style={{ "--columns": `repeat(${days.length}, minmax(0, 1fr))` } as CSSProperties}>
      {days.map((day) => {
        const isToday = day === today;
        const dayAppointments = appointments?.filter((appointment) => appointment.day === day) ?? [];
        return (
          <section key={day} className={isToday ? "agenda-day agenda-day-today" : "agenda-day"} aria-label={`${formatShortDay(day)}${isToday ? " (aujourd'hui)" : ""}`}>
            <h3 className="agenda-day-header">
              <span className="agenda-day-name">{formatShortWeekday(day)}</span>
              <span className="agenda-day-number">{Number(day.slice(8))}</span>
            </h3>
            <div className="agenda-day-content">
              {dayAppointments.length > 0 && (
                <ul className="agenda-list">
                  {dayAppointments.map((appointment) => (
                    <AgendaAppointment key={appointment.id} appointment={appointment} onOpen={() => onOpen(appointment)} />
                  ))}
                </ul>
              )}
              {appointments && dayAppointments.length === 0 && <p className="agenda-empty">Aucun rendez-vous</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
