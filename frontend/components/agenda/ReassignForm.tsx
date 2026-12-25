"use client";

import { useId, useState } from "react";
import SlotPicker from "@/components/appointments/SlotPicker";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { describeSlot, type Agent, type SlotChoice } from "@/lib/appointments";
import { getFullName } from "@/lib/person";

type Props = {
  titleId: string;
  appointmentId: string;
  viewerId: string;
  /** Autres agents en activité. */
  agents: Agent[];
  error: string | null;
  isSaving: boolean;
  onBack: () => void;
  /** Sans créneau, le rendez-vous garde le sien. */
  onConfirm: (agent: Agent, slot: SlotChoice | null) => void;
};

/** Réaffectation d'un rendez-vous à un autre agent, au même créneau ou à un autre. */
export default function ReassignForm({ titleId, appointmentId, viewerId, agents, error, isSaving, onBack, onConfirm }: Props) {
  const agentFieldId = useId();
  const [newAgent, setNewAgent] = useState<Agent | undefined>(agents[0]);
  const [isChangingSlot, setIsChangingSlot] = useState(false);
  const [chosenSlot, setChosenSlot] = useState<SlotChoice | null>(null);

  function changeSlotToo(isChanging: boolean) {
    setIsChangingSlot(isChanging);
    setChosenSlot(null);
  }

  return (
    <>
      <h2 id={titleId}>Réaffecter le rendez-vous</h2>
      {newAgent ? (
        <>
          <Champ id={agentFieldId} label="Nouvel agent" requis>
            <select id={agentFieldId} value={newAgent.id} onChange={(event) => { setNewAgent(agents.find(({ id }) => id === event.target.value)); setChosenSlot(null); }}>
              {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.id === viewerId ? "Vous" : getFullName(agent)}</option>)}
            </select>
          </Champ>
          <button type="button" className="file-action" aria-expanded={isChangingSlot} onClick={() => changeSlotToo(!isChangingSlot)}>
            {isChangingSlot ? "Garder le même créneau" : "Choisir aussi un autre créneau"}
          </button>
          {isChangingSlot && (
            <SlotPicker key={`${newAgent.id} ${error}`} search={{ agentId: newAgent.id, appointmentId }} chosenSlot={chosenSlot}
              onChoose={setChosenSlot} onDayChange={() => setChosenSlot(null)} />
          )}
          <p className="hint">
            {chosenSlot ? `Nouveau créneau : ${describeSlot(chosenSlot)}. L'agent choisi et le bénéficiaire seront prévenus.` : "L'agent choisi sera prévenu."}
          </p>
        </>
      ) : <Message type="info">Aucun autre agent en activité.</Message>}
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onBack}>
          Retour
        </button>
        <button type="button" className="btn" disabled={!newAgent || isSaving || (isChangingSlot && !chosenSlot)} onClick={() => newAgent && onConfirm(newAgent, chosenSlot)}>
          Réaffecter
        </button>
      </div>
    </>
  );
}
