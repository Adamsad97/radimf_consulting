"use client";

import { useId, useState } from "react";
import Champ from "@/components/ui/Champ";
import { useVueAdmin } from "@/components/agenda/VueAgenda";
import { agents, nomAgent } from "@/lib/agenda";

type Props = {
  titreId: string;
  agentActuel: string;
  onRetour: () => void;
  onValider: (agentId: string) => void;
};

/** Réaffectation d'un rendez-vous à un autre agent autorisé. */
export default function FormReaffecter({ titreId, agentActuel, onRetour, onValider }: Props) {
  const selectId = useId();
  const vueAdmin = useVueAdmin();
  const autres = agents.filter((agent) => agent.id !== agentActuel);
  const [choix, setChoix] = useState(autres[0]?.id ?? "");

  return (
    <>
      <h2 id={titreId}>Réaffecter le rendez-vous</h2>
      <Champ id={selectId} label="Nouvel agent" requis>
        <select id={selectId} value={choix} onChange={(evenement) => setChoix(evenement.target.value)}>
          {autres.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {nomAgent(agent.id, vueAdmin)}
            </option>
          ))}
        </select>
      </Champ>
      <p className="hint">L&apos;agent choisi et le bénéficiaire seront prévenus.</p>
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onRetour}>
          Retour
        </button>
        <button type="button" className="btn" onClick={() => onValider(choix)}>
          Réaffecter
        </button>
      </div>
    </>
  );
}
