"use client";

import Link from "next/link";
import { useId } from "react";
import { useBeneficiarySearch } from "@/components/beneficiaries/useBeneficiarySearch";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import Surligne from "@/components/ui/Surligne";
import Vide from "@/components/ui/Vide";
import { beneficiarySituations, UNASSIGNED, type BeneficiaryFilters } from "@/lib/beneficiaries";
import { getFullName, type PersonName } from "@/lib/person";
import { initiales, nombre, normaliser } from "@/lib/texte";

const BENEFICIARIES_PER_PAGE = 5;

/** Annuaire de tous les bénéficiaires (administration) : recherche, filtres par agent référent et par situation, ordre alphabétique. */
export default function BeneficiaryDirectory({ agents }: { agents: (PersonName & { id: string })[] }) {
  const searchId = useId();
  const agentId = useId();
  const situationId = useId();
  const { filters, change, page, error, isTextLongEnough } = useBeneficiarySearch(BENEFICIARIES_PER_PAGE);
  const highlightedText = isTextLongEnough ? normaliser(filters.search) : "";

  return (
    <>
      <div className="filtres-journal">
        <div className="filtre">
          <label htmlFor={searchId} className="recherche-label">Rechercher</label>
          <input id={searchId} type="search" placeholder="Nom, dossier, téléphone…" value={filters.search}
            onChange={(event) => change({ search: event.target.value })} />
        </div>
        <div className="filtre">
          <label htmlFor={agentId} className="recherche-label">Agent référent</label>
          <select id={agentId} value={filters.referentAgentId} onChange={(event) => change({ referentAgentId: event.target.value })}>
            <option value="">Tous les agents</option>
            {agents.map((agent) => <option key={agent.id} value={agent.id}>{getFullName(agent)}</option>)}
            <option value={UNASSIGNED}>Non affectés</option>
          </select>
        </div>
        <div className="filtre">
          <label htmlFor={situationId} className="recherche-label">Situation</label>
          <select id={situationId} value={filters.situation}
            onChange={(event) => change({ situation: event.target.value as BeneficiaryFilters["situation"] })}>
            <option value="">Toutes les situations</option>
            {Object.entries(beneficiarySituations).map(([situation, label]) => <option key={situation} value={situation}>{label}</option>)}
          </select>
        </div>
      </div>
      {error && <Message type="alerte">{error}</Message>}
      {!page && !error && <Message type="info">Chargement…</Message>}
      {page && (
        <>
          <p className="hint" aria-live="polite">{nombre(page.totalCount, "bénéficiaire")}</p>
          {page.beneficiaries.length > 0 ? (
            <ul key={filters.page} className="demandes liste-paginee">
              {page.beneficiaries.map((beneficiary) => (
                <li key={beneficiary.id} className="demande directory-row">
                  <span className="charge-initiales" aria-hidden="true">{initiales(getFullName(beneficiary))}</span>
                  <span className="file-infos">
                    <span className="file-name"><Surligne texte={getFullName(beneficiary)} terme={highlightedText} /></span>
                    <span className="file-meta">
                      {beneficiary.latestCaseFileReference ? <Surligne texte={beneficiary.latestCaseFileReference} terme={highlightedText} /> : "Aucun dossier"}
                      {" · "}
                      {beneficiary.referentAgent ? `Suivi par ${getFullName(beneficiary.referentAgent)}` : "Non affecté"}
                    </span>
                  </span>
                  <span className="directory-labels">
                    <span className={beneficiary.hasAccount ? "pill" : "pill pill-neutre"}>{beneficiary.hasAccount ? "Compte en ligne" : "Sans compte"}</span>
                    {!beneficiary.email && <span className="pill pill-a-faire">Sans e-mail</span>}
                  </span>
                  <Link href={`/espace-admin/beneficiaires/${beneficiary.id}`} className="file-action">Voir la fiche</Link>
                </li>
              ))}
            </ul>
          ) : (
            <Vide>{highlightedText ? "Aucun bénéficiaire ne correspond à cette recherche." : "Aucun bénéficiaire avec ces filtres."}</Vide>
          )}
          <Pagination page={filters.page} parPage={BENEFICIARIES_PER_PAGE} total={page.totalCount} libelle="bénéficiaires"
            onPage={(newPage) => change({ page: newPage })} />
        </>
      )}
    </>
  );
}
