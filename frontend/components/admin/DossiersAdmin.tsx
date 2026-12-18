"use client";

import { useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import FenetreTransfert from "@/components/dossiers/FenetreTransfert";
import BoutonTri from "@/components/ui/BoutonTri";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import Vide from "@/components/ui/Vide";
import { agentsAffectables } from "@/lib/affectations";
import { nomCompte } from "@/lib/comptes";
import { aujourdhuiFormate, nomAgentDossier, nouvelIdDossier, tousLesDossiers, transfererDossier, type DossierAgent } from "@/lib/dossiers-agent";
import { inscrireJournal } from "@/lib/journal";
import { finirPhrase, normaliser } from "@/lib/texte";
import { useListe } from "@/components/ui/useListe";

const libellesPartage = { tous: "Partagé avec tous", agents: "Partagé avec certains" } as const;

/**
 * Supervision des dossiers : qui suit quoi, et réaffectation (agent absent ou désactivé),
 * avec une note de transmission pour l'agent qui reprend. L'administrateur ne modifie pas le contenu.
 */
export default function DossiersAdmin() {
  const ids = { recherche: useId(), agent: useId() };
  const parametres = useSearchParams();
  const [agent, setAgent] = useState(parametres.get("agent") ?? "");
  const [recherche, setRecherche] = useState("");
  const [aReaffecter, setAReaffecter] = useState<DossierAgent | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  // Relu à chaque rendu : une réaffectation met la liste à jour.
  const [, setVersion] = useState(0);

  const agents = agentsAffectables();
  const actif = (id: string) => agents.find((agentDeLaListe) => agentDeLaListe.id === id)?.actif ?? false;
  const terme = normaliser(recherche);
  const liste = useListe(
    tousLesDossiers().filter(
      (dossier) => (!agent || dossier.agentId === agent) && normaliser(`${dossier.reference} ${dossier.titre} ${dossier.beneficiaireNom}`).includes(terme),
    ),
    { parPage: 5, dateDe: (dossier) => dossier.ouverture },
  );

  function reaffecter(dossier: DossierAgent, agentId: string, note: string, prevenir: boolean) {
    const precedent = nomAgentDossier(dossier.agentId);
    const nouveau = nomAgentDossier(agentId);
    // TODO : via l'API (nouvel agent prévenu, et le bénéficiaire si demandé).
    transfererDossier(dossier, agentId, {
      id: nouvelIdDossier("t"), date: aujourdhuiFormate(), expediteur: `L'administrateur (pour ${precedent})`, destinataire: nouveau, note,
    });
    inscrireJournal({ auteur: "Vous", role: "admin", type: "dossier",
      action: `Dossier réaffecté de ${precedent} à ${nouveau} (note de transmission jointe${prevenir ? ", bénéficiaire prévenu" : ""})`,
      objet: `${dossier.reference} · ${dossier.beneficiaireNom}` });
    setAReaffecter(null);
    setVersion((versionPrecedente) => versionPrecedente + 1);
    setRetour(finirPhrase(`Le dossier ${dossier.reference} (${dossier.beneficiaireNom}) est désormais suivi par ${nouveau}`));
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="filtres-journal">
        <div className="field filtre">
          <label htmlFor={ids.recherche}>Rechercher</label>
          <input id={ids.recherche} type="search" placeholder="Référence, démarche, bénéficiaire" value={recherche}
            onChange={(evenement) => { setRecherche(evenement.target.value); liste.allerA(1); }} />
        </div>
        <div className="field filtre">
          <label htmlFor={ids.agent}>Agent</label>
          <select id={ids.agent} value={agent} onChange={(evenement) => { setAgent(evenement.target.value); liste.allerA(1); }}>
            <option value="">Tous les agents</option>
            {agents.map((agentDeLaListe) => (
              <option key={agentDeLaListe.id} value={agentDeLaListe.id}>
                {nomCompte(agentDeLaListe)}{agentDeLaListe.actif ? "" : " (désactivé)"}
              </option>
            ))}
          </select>
        </div>
        <BoutonTri {...liste.tri} />
      </div>

      {liste.triees.length === 0 ? (
        <Vide>Aucun dossier ne correspond.</Vide>
      ) : (
        <>
        <ul key={liste.cle} className="demandes liste-paginee">
          {liste.visibles.map((dossier) => (
            <li key={dossier.reference} className="demande">
              <span className="file-infos">
                <span className="file-name">{dossier.titre}</span>
                <span className="file-meta">
                  {dossier.reference} · {dossier.beneficiaireNom} · suivi par {nomAgentDossier(dossier.agentId)}
                  {dossier.statut === "cloture" ? " · clôturé" : ""}
                </span>
              </span>
              {!actif(dossier.agentId) && <span className="pill pill-a-faire">Agent désactivé</span>}
              {dossier.partage.mode !== "prive" && <span className="pill pill-neutre">{libellesPartage[dossier.partage.mode]}</span>}
              {dossier.statut === "en-cours" && (
                <button type="button" className="file-action" onClick={() => setAReaffecter(dossier)}>
                  Réaffecter
                </button>
              )}
            </li>
          ))}
        </ul>
        <Pagination {...liste.pagination} libelle="dossiers" />
        </>
      )}

      {aReaffecter && (
        <FenetreTransfert ouvert parAdmin beneficiaireNom={aReaffecter.beneficiaireNom} agentActuel={aReaffecter.agentId}
          onFermer={() => setAReaffecter(null)}
          onTransferer={(agentId, note, prevenir) => reaffecter(aReaffecter, agentId, note, prevenir)} />
      )}
    </>
  );
}
