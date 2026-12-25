"use client";

import { useEffect, useId, useState } from "react";
import { countCaseFiles, searchCaseFiles } from "@/app/actions/case-files";
import CaseFileCard from "@/components/case-files/CaseFileCard";
import CaseFileSortButton from "@/components/case-files/CaseFileSortButton";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useApiSearch } from "@/components/ui/useApiSearch";
import Vide from "@/components/ui/Vide";
import { caseFileTabs, type CaseFileFilters, type CaseFileTab } from "@/lib/case-files";

const CASE_FILES_PER_PAGE = 5;
const initialFilters: CaseFileFilters = { tab: "open", search: "", agentId: "", order: "newest", page: 1, pageSize: CASE_FILES_PER_PAGE };

/** Dossiers de l'agent : onglets « En cours » / « Clôturés » / « Partagés avec moi » (avis demandé), et recherche. */
export default function CaseFileList() {
  const searchId = useId();
  const { filters, change, page, error } = useApiSearch(searchCaseFiles, initialFilters);
  const [counts, setCounts] = useState<Record<CaseFileTab, number> | null>(null);

  // Relancé aussi au retour sur la page : un dossier a pu être clôturé ou partagé entre-temps.
  useEffect(() => {
    let isOutdated = false;
    countCaseFiles().then((result) => {
      if (!isOutdated && result.error === null) setCounts(result.data);
    });
    return () => { isOutdated = true; };
  }, []);

  return (
    <>
      <div className="onglets" role="tablist" aria-label="Statut des dossiers">
        {(Object.entries(caseFileTabs) as [CaseFileTab, string][]).map(([tab, label]) => (
          <button key={tab} type="button" role="tab" aria-selected={filters.tab === tab}
            className={filters.tab === tab ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => change({ tab })}>
            {label}{counts && ` (${counts[tab]})`}
          </button>
        ))}
      </div>

      <label htmlFor={searchId} className="recherche-label">
        Rechercher un dossier
      </label>
      <input id={searchId} type="search" className="recherche-champ" placeholder="Référence, démarche ou nom du bénéficiaire"
        value={filters.search} onChange={(event) => change({ search: event.target.value })} />
      <CaseFileSortButton order={filters.order} onChange={(order) => change({ order })} />

      {error && <Message type="alerte">{error}</Message>}
      {!page && !error && <Message type="info">Chargement…</Message>}
      {page && (page.caseFiles.length > 0 ? (
        <>
          <ul key={`${filters.order}-${filters.page}`} className="case-file-list agent-case-files liste-paginee">
            {page.caseFiles.map((caseFile) => <CaseFileCard key={caseFile.id} caseFile={caseFile} />)}
          </ul>
          <Pagination page={filters.page} parPage={CASE_FILES_PER_PAGE} total={page.totalCount} libelle="dossiers"
            onPage={(newPage) => change({ page: newPage })} />
        </>
      ) : <Vide>Aucun dossier ne correspond.</Vide>)}
    </>
  );
}
