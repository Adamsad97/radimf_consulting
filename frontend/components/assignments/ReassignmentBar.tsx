"use client";

import { useId } from "react";
import { getFullName, type PersonName } from "@/lib/person";

type Props = {
  selectedCount: number;
  /** Agents actifs, sans l'agent actuel. */
  possibleAgents: (PersonName & { id: string })[];
  newAgentId: string;
  onNewAgent: (agentId: string) => void;
  /** Faux pour des bénéficiaires non affectés : aucun agent n'a de rendez-vous à transmettre. */
  canTransfer: boolean;
  /** Agent désactivé : ses rendez-vous partent forcément avec ses bénéficiaires. */
  isTransferRequired: boolean;
  mustTransfer: boolean;
  onMustTransfer: (mustTransfer: boolean) => void;
  isLoading: boolean;
  onReassign: () => void;
};

/** Choix de l'agent qui reprend les bénéficiaires cochés. */
export default function ReassignmentBar({
  selectedCount, possibleAgents, newAgentId, onNewAgent, canTransfer, isTransferRequired, mustTransfer, onMustTransfer, isLoading, onReassign,
}: Props) {
  const agentFieldId = useId();
  const transferFieldId = useId();

  return (
    <div className="reassignment">
      <div className="reassignment-agent">
        <label htmlFor={agentFieldId} className="recherche-label">Confier la sélection à</label>
        <select id={agentFieldId} value={newAgentId} onChange={(event) => onNewAgent(event.target.value)}>
          {possibleAgents.map((agent) => <option key={agent.id} value={agent.id}>{getFullName(agent)}</option>)}
        </select>
      </div>
      <button type="button" className="btn" disabled={selectedCount === 0 || !newAgentId || isLoading} onClick={onReassign}>
        {isLoading ? "Chargement…" : `Réaffecter (${selectedCount})`}
      </button>
      {canTransfer && (
        <div className="field-check reassignment-appointments">
          <input id={transferFieldId} type="checkbox" checked={mustTransfer} disabled={isTransferRequired}
            onChange={(event) => onMustTransfer(event.target.checked)} />
          <label htmlFor={transferFieldId}>
            Transférer aussi leurs rendez-vous à venir au nouvel agent (selon ses créneaux libres)
            {isTransferRequired && " : obligatoire, ce compte est désactivé"}
          </label>
        </div>
      )}
    </div>
  );
}
