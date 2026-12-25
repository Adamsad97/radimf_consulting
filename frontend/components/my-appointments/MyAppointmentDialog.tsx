"use client";

import { useId, useState } from "react";
import { cancelMyAppointment, moveMyAppointment } from "@/app/actions/online-booking";
import CancellationForm from "@/components/appointments/CancellationForm";
import MoveForm from "@/components/appointments/MoveForm";
import Fenetre from "@/components/ui/Fenetre";
import { describeSlot, type MyAppointment } from "@/lib/appointments";
import { formatLongDay, formatTime } from "@/lib/format-date-time";

export type MyAppointmentAction = "move" | "cancel";
type OpenedAppointment = { appointment: MyAppointment; action: MyAppointmentAction };
type Props = { agencyPhoneNumber: string; onClose: () => void; onSuccess: (text: string) => void };

/** Fenêtre de modification ou d'annulation d'un rendez-vous par la personne elle-même ; `opened` null : fermée. */
export default function MyAppointmentDialog({ opened, ...props }: Props & { opened: OpenedAppointment | null }) {
  const titleId = useId();
  return (
    <Fenetre ouvert={opened !== null} onFermer={props.onClose} titreId={titleId} className={opened?.action === "move" ? "modal modal-large" : "modal"}>
      {opened && <DialogContent {...props} {...opened} titleId={titleId} />}
    </Fenetre>
  );
}

function DialogContent({ appointment, action, titleId, agencyPhoneNumber, onClose, onSuccess }: Props & OpenedAppointment & { titleId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { id, day, startTime, serviceOffering } = appointment;

  async function save(change: () => Promise<string | null>, successText: string) {
    setIsSaving(true);
    const newError = await change();
    setIsSaving(false);
    setError(newError);
    if (newError === null) onSuccess(successText);
  }
  const formProps = { titleId, error, isSaving };

  return action === "move" ? (
    <MoveForm {...formProps} title="Modifier le rendez-vous" search={{ ownAppointmentId: id }} backText="Fermer" onBack={onClose}
      onConfirm={(slot) => save(() => moveMyAppointment(id, slot), `Votre rendez-vous a bien été déplacé au ${describeSlot(slot)}. Il est confirmé.`)}>
      <p className="hint">Actuellement : {describeSlot(appointment)} · {serviceOffering.title}</p>
      <p className="hint">Aucun créneau ne vous convient ? Appelez l&apos;agence au {agencyPhoneNumber}.</p>
    </MoveForm>
  ) : (
    <CancellationForm {...formProps} onKeep={onClose}
      summary={<>Rendez-vous du <strong>{formatLongDay(day)}</strong> à <strong>{formatTime(startTime)}</strong> · {serviceOffering.title}.</>}
      onConfirm={(reason) => save(() => cancelMyAppointment(id, reason), `Votre rendez-vous du ${describeSlot(appointment)} a bien été annulé.`)} />
  );
}
