"use client";

import { useId, useState } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import type { NewSharing, Sharing } from "@/lib/case-files";
import { getFullName, type PersonName } from "@/lib/person";

type Props = {
  isOpen: boolean;
  /** Partage actuel, pour le modifier. */
  sharing: Sharing;
  /** Collègues en activité. */
  colleagues: (PersonName & { id: string })[];
  onClose: () => void;
  /** Renvoie l'erreur à afficher, ou null. */
  onShare: (sharing: NewSharing) => Promise<string | null>;
};

/** Partage d'un dossier pour avis : avec tous les agents ou avec des agents choisis, et la question posée. */
export default function SharingDialog({ isOpen, ...props }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={isOpen} onFermer={props.onClose} titreId={titleId}>
      <DialogContent {...props} titleId={titleId} />
    </Fenetre>
  );
}

function DialogContent({ titleId, sharing, colleagues, onClose, onShare }: Omit<Props, "isOpen"> & { titleId: string }) {
  const allAgentsId = useId();
  const selectedAgentsId = useId();
  const questionId = useId();
  const [mode, setMode] = useState<"all_agents" | "selected_agents">(sharing.mode === "selected_agents" ? "selected_agents" : "all_agents");
  // Un agent invité puis suspendu n'est plus proposé : l'API refuserait de l'inviter de nouveau.
  const [invitedAgentIds, setInvitedAgentIds] = useState(() =>
    sharing.invitedAgents.map(({ id }) => id).filter((invitedId) => colleagues.some(({ id }) => id === invitedId)));
  const [question, setQuestion] = useState(sharing.question);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function toggleAgent(agentId: string, isInvited: boolean) {
    setInvitedAgentIds((agentIds) => (isInvited ? [...agentIds, agentId] : agentIds.filter((id) => id !== agentId)));
    setError(null);
  }

  async function share() {
    if (mode === "selected_agents" && invitedAgentIds.length === 0) return setError("Choisissez au moins un agent.");
    if (!question.trim()) return setError("Indiquez sur quoi vous souhaitez un avis.");
    setIsSaving(true);
    setError(await onShare({ mode, invitedAgentIds: mode === "selected_agents" ? invitedAgentIds : [], question: question.trim() }));
    setIsSaving(false);
  }

  return (
    <>
      <h2 id={titleId}>Demander un avis</h2>
      <p>Les agents invités consultent le dossier <strong>sans pouvoir le modifier</strong>.</p>
      <fieldset className="choix-partage">
        <legend>Partager avec</legend>
        <div className="field-check">
          <input id={allAgentsId} type="radio" name="sharing-mode" checked={mode === "all_agents"} onChange={() => setMode("all_agents")} />
          <label htmlFor={allAgentsId}>Tous les agents</label>
        </div>
        <div className="field-check">
          <input id={selectedAgentsId} type="radio" name="sharing-mode" checked={mode === "selected_agents"} onChange={() => setMode("selected_agents")} />
          <label htmlFor={selectedAgentsId}>Des agents choisis</label>
        </div>
        {mode === "selected_agents" && (
          <ul className="agent-choices">
            {colleagues.map((agent) => (
              <li key={agent.id} className="field-check">
                <input id={`${selectedAgentsId}-${agent.id}`} type="checkbox" checked={invitedAgentIds.includes(agent.id)}
                  onChange={(event) => toggleAgent(agent.id, event.target.checked)} />
                <label htmlFor={`${selectedAgentsId}-${agent.id}`}>{getFullName(agent)}</label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      <Champ id={questionId} label="Votre question" requis>
        <textarea id={questionId} rows={4} value={question}
          placeholder="Ex. : faut-il une attestation pour la période sans emploi, ou les bulletins de salaire suffisent-ils ?"
          onChange={(event) => { setQuestion(event.target.value); setError(null); }} />
      </Champ>
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Annuler
        </button>
        <button type="button" className="btn" disabled={isSaving} onClick={share}>
          Partager le dossier
        </button>
      </div>
    </>
  );
}
