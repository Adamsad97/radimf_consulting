import { appointmentStatusLabels, getDurationInMinutes, type Appointment } from "@/lib/appointments";
import { formatTime } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";
import { formatDuration, formatShortDuration } from "@/lib/service-offerings";

/** Rendez-vous dans la grille de la semaine (ouvre la fiche au clic). */
export default function AgendaAppointment({ appointment, onOpen }: { appointment: Appointment; onOpen: () => void }) {
  const { status, serviceOffering: { title } } = appointment;
  const [name, time, durationInMinutes] = [getFullName(appointment.beneficiary), formatTime(appointment.startTime), getDurationInMinutes(appointment)];
  return (
    <li>
      <button type="button" className={`agenda-appointment agenda-appointment-${status}`} onClick={onOpen}
        title={`${time} · ${name} · ${title} (${formatDuration(durationInMinutes)}) · ${appointmentStatusLabels[status]}`}>
        <span className="agenda-appointment-line">
          <span className="agenda-appointment-time">{time}</span>
          <span className="agenda-appointment-duration">{formatShortDuration(durationInMinutes)}</span>
        </span>
        <span className="agenda-appointment-name">{name}</span>
        <span className="agenda-appointment-meta">{title}</span>
        {status !== "confirmed" && <span className="agenda-appointment-status">{appointmentStatusLabels[status]}</span>}
      </button>
    </li>
  );
}
