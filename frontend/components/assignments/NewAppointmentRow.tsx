"use client";

import { useId } from "react";
import AgentSlotPicker from "@/components/appointments/AgentSlotPicker";
import { describeSlot, type OccupiedPeriod, type SlotChoice } from "@/lib/appointments";
import { getFullName, type PersonName } from "@/lib/person";
import { formatDuration, type ServiceOffering } from "@/lib/service-offerings";

type Beneficiary = PersonName & { id: string };
/** Premier rendez-vous avec le nouvel agent, en préparation. */
export type NewAppointment = { beneficiary: Beneficiary; serviceOffering: ServiceOffering; chosenSlot: SlotChoice | null };

type Props = {
  beneficiary: Beneficiary;
  /** null : aucun rendez-vous programmé. */
  newAppointment: NewAppointment | null;
  newAgentId: string;
  newAgentName: string;
  serviceOfferings: ServiceOffering[];
  reservedPeriods: OccupiedPeriod[];
  onChange: (newAppointment: NewAppointment | null) => void;
};

/** Bénéficiaire sans rendez-vous à transférer : possibilité d'en programmer un avec le nouvel agent. */
export default function NewAppointmentRow({ beneficiary, newAppointment, newAgentId, newAgentName, serviceOfferings, reservedPeriods, onChange }: Props) {
  const serviceFieldId = useId();
  const chooseService = (serviceOffering: ServiceOffering | undefined) => serviceOffering && onChange({ beneficiary, serviceOffering, chosenSlot: null });

  return (
    <li className="demande">
      <span className="file-infos">
        <span className="file-name">{getFullName(beneficiary)}</span>
        {!newAppointment ? (
          <span className="file-meta">Aucun rendez-vous à transférer.</span>
        ) : newAppointment.chosenSlot ? (
          <span className="chosen-slot">Nouveau rendez-vous avec {newAgentName} : {describeSlot(newAppointment.chosenSlot)}</span>
        ) : (
          <span className="piece-motif">Choisissez un créneau libre de {newAgentName}.</span>
        )}
      </span>
      {newAppointment ? (
        <button type="button" className="file-action" onClick={() => onChange(null)}>Ne pas programmer</button>
      ) : (
        <button type="button" className="file-action" onClick={() => chooseService(serviceOfferings[0])}>
          Programmer un rendez-vous avec {newAgentName}
        </button>
      )}

      {newAppointment && (
        <div className="agent-slots">
          <label htmlFor={serviceFieldId} className="recherche-label">Type de consultation</label>
          <select id={serviceFieldId} className="new-appointment-service" value={newAppointment.serviceOffering.id}
            onChange={(event) => chooseService(serviceOfferings.find(({ id }) => id === event.target.value))}>
            {serviceOfferings.map(({ id, title, durationInMinutes }) => <option key={id} value={id}>{title} ({formatDuration(durationInMinutes)})</option>)}
          </select>
          <AgentSlotPicker key={newAppointment.serviceOffering.id} search={{ agentId: newAgentId, serviceOfferingId: newAppointment.serviceOffering.id }}
            agentName={newAgentName} durationInMinutes={newAppointment.serviceOffering.durationInMinutes} chosenSlot={newAppointment.chosenSlot}
            reservedPeriods={reservedPeriods} onChoose={(chosenSlot) => onChange({ ...newAppointment, chosenSlot })} />
        </div>
      )}
    </li>
  );
}
