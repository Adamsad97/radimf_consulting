"use client";

import { useId, useState } from "react";
import { cancelAppointment, moveAppointment, reassignAppointment, recordAttendance } from "@/app/actions/appointments";
import AppointmentDetails, { type AppointmentAction } from "@/components/agenda/AppointmentDetails";
import ReassignForm from "@/components/agenda/ReassignForm";
import CancellationForm from "@/components/appointments/CancellationForm";
import MoveForm from "@/components/appointments/MoveForm";
import Fenetre from "@/components/ui/Fenetre";
import { appointmentStatusLabels, describeSlot, type Agent, type Appointment } from "@/lib/appointments";
import { formatTime } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";

type Props = {
  viewerId: string;
  activeAgents: Agent[];
  canReassign: boolean;
  cancellationReasons: string[];
  /** Enregistre un changement ; renvoie l'erreur à afficher, ou null. */
  onChange: (action: () => Promise<string | null>, successText: string) => Promise<string | null>;
  onClose: () => void;
};

/** Fenêtre d'un rendez-vous : fiche, puis déplacement, réaffectation ou annulation. */
export default function AppointmentDialog({ appointment, ...props }: Props & { appointment: Appointment | null }) {
  const titleId = useId();
  return (
    <Fenetre ouvert={appointment !== null} onFermer={props.onClose} titreId={titleId} className="modal modal-large">
      {appointment && <DialogContent key={appointment.id} {...props} appointment={appointment} titleId={titleId} />}
    </Fenetre>
  );
}

function DialogContent({ appointment, titleId, viewerId, activeAgents, canReassign, cancellationReasons, onChange, onClose }:
  Props & { appointment: Appointment; titleId: string }) {
  const [action, setAction] = useState<AppointmentAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { id, beneficiary, agent } = appointment;
  const subject = `Rendez-vous avec ${getFullName(beneficiary)}`;

  async function save(change: () => Promise<string | null>, successText: string) {
    setIsSaving(true);
    setError(null);
    setError(await onChange(change, successText));
    setIsSaving(false);
  }
  function openAction(newAction: AppointmentAction | null) {
    setError(null);
    setAction(newAction);
  }
  const formProps = { titleId, error, isSaving };

  if (action === "move") {
    return (
      <MoveForm {...formProps} title="Déplacer le rendez-vous" search={{ agentId: agent.id, appointmentId: id }} backText="Retour" onBack={() => openAction(null)}
        onConfirm={(slot) => save(() => moveAppointment(id, slot), `${subject} déplacé au ${describeSlot(slot)}.`)} />
    );
  }
  if (action === "reassign") {
    return (
      <ReassignForm {...formProps} appointmentId={id} viewerId={viewerId} agents={activeAgents.filter((activeAgent) => activeAgent.id !== agent.id)}
        onBack={() => openAction(null)}
        onConfirm={(newAgent, slot) => save(() => reassignAppointment(id, newAgent.id, slot),
          `${subject} réaffecté à ${newAgent.id === viewerId ? "vous" : getFullName(newAgent)}${slot ? ` et déplacé au ${describeSlot(slot)}` : ""}.`)} />
    );
  }
  if (action === "cancel") {
    return (
      <CancellationForm {...formProps} reasons={cancellationReasons} onKeep={() => openAction(null)}
        summary={<>Rendez-vous de <strong>{getFullName(beneficiary)}</strong> à {formatTime(appointment.startTime)}. {beneficiary.email
          ? "Le bénéficiaire sera prévenu par e-mail."
          : "Cette personne n'a pas d'adresse e-mail : prévenez-la vous-même."}</>}
        onConfirm={(reason) => save(() => cancelAppointment(id, reason), `${subject} annulé (${reason}).`)} />
    );
  }
  return (
    <AppointmentDetails {...formProps} appointment={appointment} viewerId={viewerId} canReassign={canReassign} onAction={openAction} onClose={onClose}
      onAttendance={(status) => save(() => recordAttendance(id, status), `${subject} marqué « ${appointmentStatusLabels[status].toLowerCase()} ».`)} />
  );
}
