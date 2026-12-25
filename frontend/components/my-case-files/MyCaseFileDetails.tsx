import CaseFileStatus from "@/components/case-files/CaseFileStatus";
import ReportList from "@/components/case-files/ReportList";
import StepTimeline from "@/components/case-files/StepTimeline";
import AdditionalDocumentList from "@/components/my-case-files/AdditionalDocumentList";
import RequestedDocumentList from "@/components/my-case-files/RequestedDocumentList";
import LienRetour from "@/components/ui/LienRetour";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { formatDate } from "@/lib/format-date-time";
import type { MyCaseFile } from "@/lib/my-case-files";

/** Détail d'une démarche : étapes, documents demandés et complémentaires, comptes rendus. */
export default function MyCaseFileDetails({ caseFile, rules }: { caseFile: MyCaseFile; rules: AcceptedDocuments }) {
  const { id, agentName, agentChange, closedAt, archivedAt, additionalDocuments } = caseFile;
  return (
    <>
      <LienRetour href="/espace-beneficiaire/mes-demarches">Mes démarches</LienRetour>
      <h2>{caseFile.title}</h2>
      {!closedAt && agentChange && (
        <Message type="info">
          Depuis le {formatDate(agentChange.changedAt)}, votre dossier est suivi par <strong>{agentName}</strong>{" "}
          (auparavant {agentChange.previousAgentName}). Rien ne change pour vous : votre dossier, vos
          documents et vos rendez-vous sont conservés.
        </Message>
      )}
      {archivedAt && <Message type="info">Contenu supprimé le {formatDate(archivedAt)}, à la fin de sa durée de conservation.</Message>}
      <LigneInfo label="Dossier">
        <strong>{caseFile.reference}</strong>
      </LigneInfo>
      <LigneInfo label="Votre agent">
        <strong>{agentName}</strong>
      </LigneInfo>
      <LigneInfo label="Statut">
        <CaseFileStatus caseFile={caseFile} />
      </LigneInfo>

      <h3 className="section-titre">Étapes de l&apos;accompagnement</h3>
      <StepTimeline steps={caseFile.steps} />

      <h3 className="section-titre">Documents demandés</h3>
      <RequestedDocumentList requests={caseFile.requestedDocuments.map((request) => ({ ...request, caseFileId: id }))} canSend={!closedAt} rules={rules}
        emptyText="Aucun document demandé." />

      {(!closedAt || additionalDocuments.length > 0) && (
        <>
          <h3 className="section-titre">Documents complémentaires{!closedAt && " (facultatif)"}</h3>
          <AdditionalDocumentList caseFileId={id} documents={additionalDocuments} canSend={!closedAt} rules={rules} />
        </>
      )}

      <h3 className="section-titre">Comptes rendus</h3>
      <ReportList reports={caseFile.reports} />
    </>
  );
}
