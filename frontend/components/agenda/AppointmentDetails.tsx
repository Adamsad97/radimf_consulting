"use client";

import { useState } from "react";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import { appointmentStatusLabels, describeSlot, getDurationInMinutes, hasStarted, type Appointment, type Attendance } from "@/lib/appointments";
import { formatPhoneNumber, getFullName } from "@/lib/person";
import { formatDuration } from "@/lib/service-offerings";
import { majuscule } from "@/lib/texte";

export type AppointmentAction = "move" | "reassign" | "cancel";

type Props = {
  appointment: Appointment;
  titleId: string;
  viewerId: string;
  canReassign: boolean;
  error: string | null;
  isSaving: boolean;
  onAction: (action: AppointmentAction) => void;
  onAttendance: (status: Attendance) => void;
  onClose: () => void;
};

/** Fiche d'un rendez-vous et actions possibles selon son état. */
export default function AppointmentDetails({ appointment, titleId, viewerId, canReassign, error, isSaving, onAction, onAttendance, onClose }: Props) {
  const { beneficiary, agent, serviceOffering, status, notes, cancellationReason, latestCaseFileReference } = appointment;
  const [isStarted] = useState(() => hasStarted(appointment));
  const isConfirmed = status === "confirmed";
  return (
    <>
      <h2 id={titleId}>{majuscule(describeSlot(appointment))}</h2>
      <LigneInfo label="Consultation">
        <strong>{serviceOffering.title} · {formatDuration(getDurationInMinutes(appointment))}</strong>
      </LigneInfo>
      <LigneInfo label="Bénéficiaire">
        <strong>
          {getFullName(beneficiary)}
          {!beneficiary.hasAccount && <span className="pill pill-neutre pill-apres">Sans compte</span>}
        </strong>
      </LigneInfo>
      <LigneInfo label="Contact">
        <span>{[beneficiary.phoneNumber && formatPhoneNumber(beneficiary.phoneNumber), beneficiary.email].filter(Boolean).join(" · ") || "—"}</span>
      </LigneInfo>
      {latestCaseFileReference && <LigneInfo label="Dossier"><strong>{latestCaseFileReference}</strong></LigneInfo>}
      <LigneInfo label="Agent">
        <strong>{agent.id === viewerId ? "Vous" : getFullName(agent)}</strong>
      </LigneInfo>
      <LigneInfo label="Statut">
        <span className={isConfirmed || status === "completed" ? "pill" : "pill pill-neutre"}>{appointmentStatusLabels[status]}</span>
      </LigneInfo>
      {notes && <LigneInfo label="Précisions"><span>{notes}</span></LigneInfo>}
      {cancellationReason && <LigneInfo label="Motif d'annulation"><span>{cancellationReason}</span></LigneInfo>}

      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        {isConfirmed && !isStarted && (
          <>
            <button type="button" className="btn btn-outline" onClick={() => onAction("move")}>
              Déplacer
            </button>
            {canReassign && (
              <button type="button" className="btn btn-outline" onClick={() => onAction("reassign")}>
                Réaffecter
              </button>
            )}
            <button type="button" className="btn btn-outline-danger" onClick={() => onAction("cancel")}>
              Annuler
            </button>
          </>
        )}
        {isConfirmed && isStarted && (
          <>
            <button type="button" className="btn" disabled={isSaving} onClick={() => onAttendance("completed")}>
              Marquer effectué
            </button>
            <button type="button" className="btn btn-outline" disabled={isSaving} onClick={() => onAttendance("absent")}>
              Marquer absent
            </button>
          </>
        )}
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Fermer
        </button>
      </div>
    </>
  );
}
