import type { MyAppointmentAction } from "@/components/my-appointments/MyAppointmentDialog";
import { appointmentStatusLabels, describeSlot, getDurationInMinutes, type MyAppointment } from "@/lib/appointments";
import { formatDuration } from "@/lib/service-offerings";

type Props = {
  appointment: MyAppointment;
  /** Absente dans l'historique : la carte est alors en lecture seule. */
  onOpen?: (action: MyAppointmentAction) => void;
};

/** Carte d'un rendez-vous : date, consultation, statut et actions. */
export default function MyAppointmentCard({ appointment, onOpen }: Props) {
  // Passé, en attendant que l'agent indique si la personne est venue.
  const statusLabel = !onOpen && appointment.status === "confirmed" ? "Passé" : appointmentStatusLabels[appointment.status];
  return (
    <li className="my-appointment">
      <div className="my-appointment-details">
        <p className="my-appointment-date">{describeSlot(appointment)}</p>
        <p className="my-appointment-meta">{appointment.serviceOffering.title} · {formatDuration(getDurationInMinutes(appointment))}</p>
        <span className={onOpen ? "pill" : "pill pill-neutre"}>{statusLabel}</span>
      </div>
      {onOpen && (
        <div className="my-appointment-actions">
          <button type="button" className="btn btn-outline" onClick={() => onOpen("move")}>
            Modifier
          </button>
          <button type="button" className="btn btn-outline-danger" onClick={() => onOpen("cancel")}>
            Annuler
          </button>
        </div>
      )}
    </li>
  );
}
