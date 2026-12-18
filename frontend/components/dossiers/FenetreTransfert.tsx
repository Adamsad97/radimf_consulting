"use client";

import { useId, useState } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { agentsAffectables } from "@/lib/affectations";
import { nomCompte } from "@/lib/comptes";

/** Une note trop courte n'aide pas l'agent qui reprend le dossier. */
const LONGUEUR_MINIMALE = 30;

type Props = {
  ouvert: boolean;
  beneficiaireNom: string;
  /** Agent qui suit actuellement le dossier (exclu de la liste). */
  agentActuel: string;
  /** Réaffectation par l'administrateur (et non transfert par l'agent lui-même). */
  parAdmin?: boolean;
  onFermer: () => void;
  onTransferer: (agentId: string, note: string, prevenirBeneficiaire: boolean) => void;
};

/** Transfert d'un dossier à un autre agent, avec une note de transmission obligatoire. */
export default function FenetreTransfert({ ouvert, ...props }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={ouvert} onFermer={props.onFermer} titreId={titreId}>
      <Contenu titreId={titreId} {...props} />
    </Fenetre>
  );
}

function Contenu({ titreId, beneficiaireNom, agentActuel, parAdmin = false, onFermer, onTransferer }: Omit<Props, "ouvert"> & { titreId: string }) {
  const ids = { agent: useId(), note: useId(), prevenir: useId() };
  const [agentId, setAgentId] = useState("");
  const [note, setNote] = useState("");
  const [prevenir, setPrevenir] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  // Seuls les agents actifs peuvent reprendre un dossier.
  const agents = agentsAffectables().filter((agent) => agent.actif && agent.id !== agentActuel);

  function valider() {
    if (!agentId) return setErreur("Choisissez l'agent qui reprend le dossier.");
    if (note.trim().length < LONGUEUR_MINIMALE) {
      return setErreur(`Rédigez une note de transmission d'au moins ${LONGUEUR_MINIMALE} caractères pour l'agent qui reprend le dossier.`);
    }
    onTransferer(agentId, note.trim(), prevenir);
  }

  return (
    <>
      <h2 id={titreId}>{parAdmin ? "Réaffecter le dossier" : "Transférer le dossier"}</h2>
      <p>
        Le dossier, ses pièces et son historique passent à l&apos;agent choisi.
        {parAdmin ? " L'agent précédent n'y aura plus accès." : " Vous n'y aurez plus accès ensuite."}
      </p>
      <Champ id={ids.agent} label="Agent qui reprend le dossier" requis>
        <select id={ids.agent} value={agentId} onChange={(evenement) => { setAgentId(evenement.target.value); setErreur(null); }}>
          <option value="" disabled>
            Choisir un agent
          </option>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {nomCompte(agent)}
            </option>
          ))}
        </select>
      </Champ>
      <Champ id={ids.note} label="Note de transmission" requis>
        <textarea id={ids.note} rows={6} value={note}
          placeholder="Ex. : premier rendez-vous fait, reste l'acte de naissance (délai d'envoi du pays). Préfère être joint le matin."
          onChange={(evenement) => { setNote(evenement.target.value); setErreur(null); }} />
      </Champ>
      <div className="field-check">
        <input id={ids.prevenir} type="checkbox" checked={prevenir} onChange={(evenement) => setPrevenir(evenement.target.checked)} />
        <label htmlFor={ids.prevenir}>Prévenir {beneficiaireNom} du changement d&apos;agent</label>
      </div>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="btn" onClick={valider}>
          {parAdmin ? "Réaffecter le dossier" : "Transférer le dossier"}
        </button>
      </div>
    </>
  );
}
