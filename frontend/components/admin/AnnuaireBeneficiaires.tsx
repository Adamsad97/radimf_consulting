"use client";

import Link from "next/link";
import { useId, useState } from "react";
import Pagination from "@/components/ui/Pagination";
import Surligne from "@/components/ui/Surligne";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { agentsAffectables, NON_AFFECTES, nomAgentAffecte } from "@/lib/affectations";
import { beneficiairesConnus, useAffectations } from "@/lib/affectations-memoire";
import { nomComplet, type Beneficiaire } from "@/lib/beneficiaires";
import { useCoordonneesCorrigees } from "@/lib/beneficiaires-memoire";
import { nomCompte } from "@/lib/comptes";
import { initiales, nombre, normaliser } from "@/lib/texte";

type Situation = "toutes" | "compte" | "sans-compte" | "sans-email";
const libellesSituation: Record<Situation, string> = {
  toutes: "Toutes les situations",
  compte: "Avec un compte en ligne",
  "sans-compte": "Sans compte en ligne",
  "sans-email": "Sans adresse e-mail",
};
const correspond: Record<Situation, (beneficiaire: Beneficiaire) => boolean> = {
  toutes: () => true,
  compte: (beneficiaire) => beneficiaire.aUnCompte,
  "sans-compte": (beneficiaire) => !beneficiaire.aUnCompte,
  "sans-email": (beneficiaire) => !beneficiaire.email,
};

/**
 * Annuaire de tous les bénéficiaires (administration) : recherche (nom, prénom, dossier, téléphone),
 * filtres par agent référent et par situation, ordre alphabétique, 5 par page.
 */
export default function AnnuaireBeneficiaires() {
  const ids = { recherche: useId(), agent: useId(), situation: useId() };
  const affectations = useAffectations();
  const corriger = useCoordonneesCorrigees();
  const [recherche, setRecherche] = useState("");
  const [agent, setAgent] = useState("tous");
  const [situation, setSituation] = useState<Situation>("toutes");
  const terme = normaliser(recherche);
  const agentDe = (beneficiaire: Beneficiaire) => affectations[beneficiaire.id] ?? NON_AFFECTES;
  const trouves = beneficiairesConnus().map(corriger)
    .filter((beneficiaire) => (agent === "tous" || agentDe(beneficiaire) === agent) && correspond[situation](beneficiaire) &&
      normaliser(`${nomComplet(beneficiaire)} ${beneficiaire.nom} ${beneficiaire.prenoms} ${beneficiaire.dossier ?? ""} ${beneficiaire.telephone}`).includes(terme))
    .sort((premier, second) => nomComplet(premier).localeCompare(nomComplet(second), "fr"));
  const liste = useListe(trouves, { parPage: 5 });
  const filtrer = (changement: () => void) => { changement(); liste.allerA(1); };

  return (
    <>
      <div className="filtres-journal">
        <div className="filtre">
          <label htmlFor={ids.recherche} className="recherche-label">Rechercher</label>
          <input id={ids.recherche} type="search" placeholder="Nom, dossier, téléphone…" value={recherche}
            onChange={(evenement) => filtrer(() => setRecherche(evenement.target.value))} />
        </div>
        <div className="filtre">
          <label htmlFor={ids.agent} className="recherche-label">Agent référent</label>
          <select id={ids.agent} value={agent} onChange={(evenement) => filtrer(() => setAgent(evenement.target.value))}>
            <option value="tous">Tous les agents</option>
            {agentsAffectables().map((compte) => <option key={compte.id} value={compte.id}>{nomCompte(compte)}</option>)}
            <option value={NON_AFFECTES}>Non affectés</option>
          </select>
        </div>
        <div className="filtre">
          <label htmlFor={ids.situation} className="recherche-label">Situation</label>
          <select id={ids.situation} value={situation} onChange={(evenement) => filtrer(() => setSituation(evenement.target.value as Situation))}>
            {(Object.keys(libellesSituation) as Situation[]).map((choix) => <option key={choix} value={choix}>{libellesSituation[choix]}</option>)}
          </select>
        </div>
      </div>
      <p className="hint" aria-live="polite">{nombre(trouves.length, "bénéficiaire")}</p>

      {liste.visibles.length > 0 ? (
        <ul key={liste.cle} className="demandes liste-paginee">
          {liste.visibles.map((beneficiaire) => (
            <li key={beneficiaire.id} className="demande annuaire-ligne">
              <span className="charge-initiales" aria-hidden="true">{initiales(nomComplet(beneficiaire))}</span>
              <span className="file-infos">
                <span className="file-name"><Surligne texte={nomComplet(beneficiaire)} terme={terme} /></span>
                <span className="file-meta">
                  {beneficiaire.dossier ? <Surligne texte={beneficiaire.dossier} terme={terme} /> : "Aucun dossier"}
                  {" · "}
                  {agentDe(beneficiaire) === NON_AFFECTES ? "Non affecté" : `Suivi par ${nomAgentAffecte(agentDe(beneficiaire))}`}
                </span>
              </span>
              <span className="annuaire-etiquettes">
                <span className={beneficiaire.aUnCompte ? "pill" : "pill pill-neutre"}>{beneficiaire.aUnCompte ? "Compte en ligne" : "Sans compte"}</span>
                {!beneficiaire.email && <span className="pill pill-a-faire">Sans e-mail</span>}
              </span>
              <Link href={`/espace-admin/beneficiaires/${beneficiaire.id}`} className="file-action">Voir la fiche</Link>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>{terme ? "Aucun bénéficiaire ne correspond à cette recherche." : "Aucun bénéficiaire avec ces filtres."}</Vide>
      )}
      <Pagination {...liste.pagination} libelle="bénéficiaires" />
    </>
  );
}
