"use client";

import { useId, useState } from "react";
import { searchCaseFiles, transferCaseFile } from "@/app/actions/case-files";
import CaseFileSortButton from "@/components/case-files/CaseFileSortButton";
import TransferDialog from "@/components/case-files/TransferDialog";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useApiSearch } from "@/components/ui/useApiSearch";
import Vide from "@/components/ui/Vide";
import type { CaseFileSummary } from "@/lib/case-files";
import { getFullName } from "@/lib/person";
import type { StaffAccount } from "@/lib/staff-accounts";

const CASE_FILES_PER_PAGE = 5;
const sharingLabels = { all_agents: "Partagé avec tous", selected_agents: "Partagé avec certains" };
const agentStatusLabels = { suspended: "Agent suspendu", deactivated: "Agent désactivé" };

type Props = {
  agents: Pick<StaffAccount, "id" | "firstName" | "lastName" | "status">[];
  /** Agent choisi d'emblée (`?agent=…`) ; texte vide : tous. */
  initialAgentId: string;
};

/**
 * Supervision des dossiers : qui suit quoi, et réaffectation (agent absent ou désactivé),
 * avec une note de transmission pour l'agent qui reprend. L'administrateur ne voit pas le contenu.
 */
export default function CaseFileDirectory({ agents, initialAgentId }: Props) {
  const searchId = useId();
  const agentFieldId = useId();
  const feedback = useActionFeedback();
  const [transferredCaseFile, setTransferredCaseFile] = useState<CaseFileSummary | null>(null);
  const { filters, change, page, error, reload } = useApiSearch(searchCaseFiles,
    { tab: "", search: "", agentId: initialAgentId, order: "newest", page: 1, pageSize: CASE_FILES_PER_PAGE });

  return (
    <>
      {feedback.message}
      <div className="filtres-journal">
        <div className="field filtre">
          <label htmlFor={searchId}>Rechercher</label>
          <input id={searchId} type="search" placeholder="Référence, démarche, bénéficiaire" value={filters.search}
            onChange={(event) => change({ search: event.target.value })} />
        </div>
        <div className="field filtre">
          <label htmlFor={agentFieldId}>Agent</label>
          <select id={agentFieldId} value={filters.agentId} onChange={(event) => change({ agentId: event.target.value })}>
            <option value="">Tous les agents</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>{getFullName(agent)}{agent.status === "deactivated" ? " (désactivé)" : ""}</option>
            ))}
          </select>
        </div>
        <CaseFileSortButton order={filters.order} onChange={(order) => change({ order })} />
      </div>

      {error && <Message type="alerte">{error}</Message>}
      {!page && !error && <Message type="info">Chargement des dossiers…</Message>}
      {page && (page.caseFiles.length > 0 ? (
        <>
          <ul key={`${filters.order}-${filters.page}`} className="demandes liste-paginee">
            {page.caseFiles.map((caseFile) => {
              const { agent, sharingMode, closedAt } = caseFile;
              return (
                <li key={caseFile.id} className="demande">
                  <span className="file-infos">
                    <span className="file-name">{caseFile.title}</span>
                    <span className="file-meta">
                      {caseFile.reference} · {getFullName(caseFile.beneficiary)} · suivi par {getFullName(agent)}
                      {closedAt && " · clôturé"}
                    </span>
                  </span>
                  {(agent.status === "suspended" || agent.status === "deactivated") && <span className="pill pill-a-faire">{agentStatusLabels[agent.status]}</span>}
                  {sharingMode !== "private" && <span className="pill pill-neutre">{sharingLabels[sharingMode]}</span>}
                  {!closedAt && (
                    <button type="button" className="file-action" aria-label={`Réaffecter le dossier ${caseFile.reference}`} onClick={() => setTransferredCaseFile(caseFile)}>
                      Réaffecter
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination page={filters.page} parPage={CASE_FILES_PER_PAGE} total={page.totalCount} libelle="dossiers"
            onPage={(newPage) => change({ page: newPage })} />
        </>
      ) : <Vide>Aucun dossier ne correspond.</Vide>)}

      <TransferDialog caseFile={transferredCaseFile} agents={agents.filter(({ status }) => status === "active")} isAdministrator
        onClose={() => setTransferredCaseFile(null)}
        onTransfer={async (caseFile, newAgent, transfer) => {
          const transferError = await transferCaseFile(caseFile.id, transfer);
          reload();
          if (transferError === null) {
            setTransferredCaseFile(null);
            feedback.showSuccess(`Le dossier ${caseFile.reference} (${getFullName(caseFile.beneficiary)}) est désormais suivi par ${getFullName(newAgent)}.`);
          }
          return transferError;
        }} />
    </>
  );
}
