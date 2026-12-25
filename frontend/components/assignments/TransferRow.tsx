"use client";

import { useState } from "react";
import AgentSlotPicker from "@/components/appointments/AgentSlotPicker";
import { describeSlot, getDurationInMinutes, type OccupiedPeriod, type SlotChoice, type TransferableAppointment } from "@/lib/appointments";
import { getFullName } from "@/lib/person";
import { formatDuration } from "@/lib/service-offerings";

/** `chosenSlot` : le même créneau s'il est libre chez le nouvel agent, sinon à choisir. */
export type Transfer = { appointment: TransferableAppointment; chosenSlot: SlotChoice | null };

type Props = {
  transfer: Transfer;
  newAgentId: string;
  newAgentName: string;
  /** Calendrier ouvert d'emblée (créneau occupé, ou un seul bénéficiaire). */
  isInitiallyOpen: boolean;
  reservedPeriods: OccupiedPeriod[];
  onChoose: (slot: SlotChoice) => void;
};

/** Un rendez-vous à venir : créneau actuel, créneaux libres du nouvel agent, créneau retenu. */
export default function TransferRow({ transfer: { appointment, chosenSlot }, newAgentId, newAgentName, isInitiallyOpen, reservedPeriods, onChoose }: Props) {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen);
  const durationInMinutes = getDurationInMinutes(appointment);

  return (
    <li className="demande">
      <span className="file-infos">
        <span className="file-name">{getFullName(appointment.beneficiary)}</span>
        <span className="file-meta">
          {appointment.serviceOffering.title} ({formatDuration(durationInMinutes)}) · rendez-vous actuel : {describeSlot(appointment)}
        </span>
        {!appointment.isSlotFree && <span className="piece-motif">Ce créneau est déjà pris chez {newAgentName}.</span>}
        {chosenSlot ? (
          <span className="chosen-slot">Créneau retenu avec {newAgentName} : {describeSlot(chosenSlot)}</span>
        ) : (
          <span className="piece-motif">Choisissez un créneau libre de {newAgentName}.</span>
        )}
      </span>
      <button type="button" className="file-action" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen}>
        {isOpen ? "Masquer les créneaux" : `Voir les créneaux de ${newAgentName}`}
      </button>
      {isOpen && (
        <AgentSlotPicker search={{ agentId: newAgentId, appointmentId: appointment.id }} agentName={newAgentName} durationInMinutes={durationInMinutes}
          chosenSlot={chosenSlot} reservedPeriods={reservedPeriods} onChoose={onChoose} />
      )}
    </li>
  );
}
