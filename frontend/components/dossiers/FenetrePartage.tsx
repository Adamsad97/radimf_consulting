"use client";

import { useId, useState } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { agentsAffectables } from "@/lib/affectations";
import { nomCompte } from "@/lib/comptes";
import { AGENT_CONNECTE, type Partage } from "@/lib/dossiers-agent";

type Props = {
  ouvert: boolean;
  /** Partage actuel (pour le modifier). */
  partage: Partage;
  onFermer: () => void;
  onPartager: (partage: Omit<Partage, "depuis">) => void;
};

/** Partage d'un dossier pour avis : avec tous les agents ou avec des agents choisis, et la question posée. */
export default function FenetrePartage({ ouvert, ...props }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={ouvert} onFermer={props.onFermer} titreId={titreId}>
      <Contenu titreId={titreId} {...props} />
    </Fenetre>
  );
}

function Contenu({ titreId, partage, onFermer, onPartager }: Omit<Props, "ouvert"> & { titreId: string }) {
  const ids = { tous: useId(), agents: useId(), question: useId() };
  const [mode, setMode] = useState<"tous" | "agents">(partage.mode === "agents" ? "agents" : "tous");
  const [choisis, setChoisis] = useState<string[]>(partage.agents);
  const [question, setQuestion] = useState(partage.question);
  const [erreur, setErreur] = useState<string | null>(null);
  // Les collègues actifs (pas soi-même).
  const agents = agentsAffectables().filter((agent) => agent.actif && agent.id !== AGENT_CONNECTE);

  function basculer(id: string, coche: boolean) {
    setChoisis((liste) => (coche ? [...liste, id] : liste.filter((agentChoisi) => agentChoisi !== id)));
    setErreur(null);
  }

  function valider() {
    if (mode === "agents" && choisis.length === 0) return setErreur("Choisissez au moins un agent.");
    if (!question.trim()) return setErreur("Indiquez sur quoi vous souhaitez un avis.");
    onPartager({ mode, agents: mode === "agents" ? choisis : [], question: question.trim() });
  }

  return (
    <>
      <h2 id={titreId}>Demander un avis</h2>
      <p>Les agents invités consultent le dossier <strong>sans pouvoir le modifier</strong>.</p>
      <fieldset className="choix-partage">
        <legend>Partager avec</legend>
        <div className="field-check">
          <input id={ids.tous} type="radio" name="mode-partage" checked={mode === "tous"} onChange={() => setMode("tous")} />
          <label htmlFor={ids.tous}>Tous les agents</label>
        </div>
        <div className="field-check">
          <input id={ids.agents} type="radio" name="mode-partage" checked={mode === "agents"} onChange={() => setMode("agents")} />
          <label htmlFor={ids.agents}>Des agents choisis</label>
        </div>
        {mode === "agents" && (
          <ul className="choix-agents">
            {agents.map((agent) => (
              <li key={agent.id} className="field-check">
                <input id={`${ids.agents}-${agent.id}`} type="checkbox" checked={choisis.includes(agent.id)}
                  onChange={(evenement) => basculer(agent.id, evenement.target.checked)} />
                <label htmlFor={`${ids.agents}-${agent.id}`}>{nomCompte(agent)}</label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      <Champ id={ids.question} label="Votre question" requis>
        <textarea id={ids.question} rows={4} value={question}
          placeholder="Ex. : faut-il une attestation pour la période sans emploi, ou les bulletins de salaire suffisent-ils ?"
          onChange={(evenement) => { setQuestion(evenement.target.value); setErreur(null); }} />
      </Champ>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="btn" onClick={valider}>
          Partager le dossier
        </button>
      </div>
    </>
  );
}
