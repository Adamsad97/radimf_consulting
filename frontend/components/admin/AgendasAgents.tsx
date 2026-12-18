"use client";

import { useId, useState } from "react";
import Agenda from "@/components/agenda/Agenda";
import Champ from "@/components/ui/Champ";
import { agents, nomAgent } from "@/lib/agenda";

/**
 * Intervention de l'administrateur sur l'agenda d'un agent (à sa demande,
 * pour corriger un agenda mal planifié). L'administrateur reste dans son espace.
 */
export default function AgendasAgents({ maintenant }: { maintenant: string }) {
  const selectId = useId();
  const [agentId, setAgentId] = useState(agents[0].id);

  return (
    <>
      <Champ id={selectId} label="Agenda de l'agent" requis>
        <select id={selectId} value={agentId} onChange={(evenement) => setAgentId(evenement.target.value)}>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {nomAgent(agent.id, true)}
            </option>
          ))}
        </select>
      </Champ>
      <Agenda maintenant={maintenant} agentId={agentId} vueAdmin />
    </>
  );
}
