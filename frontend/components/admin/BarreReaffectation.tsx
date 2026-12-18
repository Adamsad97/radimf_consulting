"use client";

import { useId } from "react";
import { nomCompte, type Compte } from "@/lib/comptes";

type Props = {
  nombre: number;
  /** Agents actifs pouvant recevoir les bénéficiaires (hors agent actuel). */
  destinations: Compte[];
  destination: string;
  onDestination: (agentId: string) => void;
  /** Proposé seulement quand les bénéficiaires quittent un agent. */
  avecRendezVous: boolean;
  /** Agent désactivé : ses rendez-vous partent forcément avec ses bénéficiaires. */
  transfertObligatoire?: boolean;
  transfererRdv: boolean;
  onTransfererRdv: (transferer: boolean) => void;
  onReaffecter: () => void;
};

/** Choix de l'agent qui reprend les bénéficiaires sélectionnés. */
export default function BarreReaffectation({
  nombre, destinations, destination, onDestination, avecRendezVous, transfertObligatoire = false, transfererRdv,
  onTransfererRdv, onReaffecter,
}: Props) {
  const ids = { agent: useId(), rdv: useId() };

  return (
    <div className="reaffectation">
      <div className="reaffectation-choix">
        <label htmlFor={ids.agent} className="recherche-label">
          Confier la sélection à
        </label>
        <select id={ids.agent} value={destination} onChange={(evenement) => onDestination(evenement.target.value)}>
          {destinations.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {nomCompte(agent)}
            </option>
          ))}
        </select>
      </div>
      <button type="button" className="btn" disabled={nombre === 0 || !destination} onClick={onReaffecter}>
        Réaffecter ({nombre})
      </button>
      {avecRendezVous && (
        <div className="field-check reaffectation-rdv">
          <input id={ids.rdv} type="checkbox" checked={transfererRdv} disabled={transfertObligatoire}
            onChange={(evenement) => onTransfererRdv(evenement.target.checked)} />
          <label htmlFor={ids.rdv}>
            Transférer aussi leurs rendez-vous à venir au nouvel agent (selon ses créneaux libres)
            {transfertObligatoire && " : obligatoire, ce compte est désactivé"}
          </label>
        </div>
      )}
    </div>
  );
}
