"use client";

import Link from "next/link";
import { useState } from "react";
import { closeCaseFile, transferCaseFile } from "@/app/actions/case-files";
import AdditionalDocumentSection from "@/components/case-files/AdditionalDocumentSection";
import AssociatedBeneficiarySection from "@/components/case-files/AssociatedBeneficiarySection";
import CaseFileStatus from "@/components/case-files/CaseFileStatus";
import ClosingDialog from "@/components/case-files/ClosingDialog";
import FollowUpSection from "@/components/case-files/FollowUpSection";
import InternalNoteSection from "@/components/case-files/InternalNoteSection";
import OpinionSection from "@/components/case-files/OpinionSection";
import ProvidedDocumentSection from "@/components/case-files/ProvidedDocumentSection";
import ReportSection from "@/components/case-files/ReportSection";
import RequestedDocumentSection from "@/components/case-files/RequestedDocumentSection";
import StepSection from "@/components/case-files/StepSection";
import TransferDialog from "@/components/case-files/TransferDialog";
import TransferNotes from "@/components/case-files/TransferNotes";
import IconeChevron from "@/components/icones/IconeChevron";
import LienRetour from "@/components/ui/LienRetour";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import type { CaseFile } from "@/lib/case-files";
import { formatDate } from "@/lib/format-date-time";
import { getFullName, type PersonName } from "@/lib/person";

type Props = {
  caseFile: CaseFile;
  viewerId: string;
  /** Permission « Clôturer un dossier ». */
  canClose: boolean;
  /** Agents en activité. */
  agents: (PersonName & { id: string })[];
  refusalReasons: string[];
  rules: AcceptedDocuments;
  reminderDelayInDays: number;
};

/** Dossier vu par l'agent. Partagé pour avis par un collègue, il se consulte sans se modifier. */
export default function CaseFileDetails({ caseFile, viewerId, canClose, agents, refusalReasons, rules, reminderDelayInDays }: Props) {
  const feedback = useActionFeedback();
  const [openedDialog, setOpenedDialog] = useState<"transfer" | "closing" | null>(null);
  /** Agent qui vient de reprendre le dossier : l'agent connecté n'y a plus accès. */
  const [newAgentName, setNewAgentName] = useState<string | null>(null);
  const { access, agent, beneficiary, closedAt } = caseFile;
  const beneficiaryName = getFullName(beneficiary);
  const isEditable = !closedAt && access !== "invited";
  const sectionProps = { caseFile, isEditable, feedback };

  if (newAgentName) {
    return (
      <>
        <h2>Dossier transféré</h2>
        <Message type="succes">
          Le dossier {caseFile.reference} ({beneficiaryName}) est désormais suivi par {newAgentName}, avec
          votre note de transmission. Vous n&apos;y avez plus accès.
        </Message>
        <Link href="/espace-pro/dossiers" className="btn">
          Retour à mes dossiers
        </Link>
      </>
    );
  }

  return (
    <>
      <LienRetour href="/espace-pro/dossiers">Dossiers</LienRetour>
      <h2>{caseFile.title}</h2>
      {access === "substitute" && (
        <Message type="info">
          Vous reprenez ce dossier pendant la suspension de <strong>{getFullName(agent)}</strong>, qui en reste
          responsable. Vos actions sont inscrites au journal.
        </Message>
      )}
      {access === "invited" && (
        <Message type="info">
          Dossier suivi par <strong>{getFullName(agent)}</strong>, partagé avec vous pour avis : consultation
          seule. Donnez votre avis dans « Avis des collègues ».
        </Message>
      )}
      {caseFile.archivedAt && <Message type="info">Contenu supprimé le {formatDate(caseFile.archivedAt)}, à la fin de sa durée de conservation.</Message>}
      <TransferNotes transfers={caseFile.transfers} />
      {feedback.message}

      <LigneInfo label="Référence">
        <strong>{caseFile.reference}</strong>
      </LigneInfo>
      <LigneInfo label="Bénéficiaire">
        {access === "responsible" ? (
          <Link href={`/espace-pro/beneficiaires/${beneficiary.id}`} className="strong-link">
            {beneficiaryName}
            <IconeChevron sens="droite" className="icon icon-apres" />
          </Link>
        ) : (
          // Bénéficiaire d'un collègue : pas d'accès à sa fiche.
          <strong>{beneficiaryName}</strong>
        )}
      </LigneInfo>
      <LigneInfo label="Ouvert le">
        <strong>{formatDate(caseFile.openedAt)}</strong>
      </LigneInfo>
      <LigneInfo label="Statut">
        <CaseFileStatus caseFile={caseFile} />
      </LigneInfo>
      {/* Transfert et clôture : décisions du responsable, pas du suppléant. */}
      {isEditable && access === "responsible" && (
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={() => setOpenedDialog("transfer")}>
            Transférer à un autre agent
          </button>
          {canClose && (
            <button type="button" className="btn btn-outline-danger" onClick={() => setOpenedDialog("closing")}>
              Clôturer l&apos;accompagnement
            </button>
          )}
        </div>
      )}

      <AssociatedBeneficiarySection {...sectionProps} />
      <OpinionSection {...sectionProps} viewerId={viewerId} colleagues={agents.filter(({ id }) => id !== agent.id && id !== viewerId)} />
      <StepSection {...sectionProps} />
      <RequestedDocumentSection {...sectionProps} refusalReasons={refusalReasons} rules={rules} reminderDelayInDays={reminderDelayInDays} />
      <AdditionalDocumentSection caseFile={caseFile} />
      <ProvidedDocumentSection {...sectionProps} rules={rules} />
      <FollowUpSection {...sectionProps} />
      <InternalNoteSection {...sectionProps} viewerId={viewerId} />
      <ReportSection {...sectionProps} />

      <ClosingDialog isOpen={openedDialog === "closing"} onClose={() => setOpenedDialog(null)}
        onConfirm={async (summary) => {
          const error = await closeCaseFile(caseFile.id, summary);
          if (error === null) {
            setOpenedDialog(null);
            feedback.showSuccess("Accompagnement clôturé. Le bénéficiaire a été informé.");
          }
          return error;
        }} />
      <TransferDialog caseFile={openedDialog === "transfer" ? caseFile : null} agents={agents} onClose={() => setOpenedDialog(null)}
        onTransfer={async ({ id }, newAgent, transfer) => {
          const error = await transferCaseFile(id, transfer);
          if (error === null) setNewAgentName(getFullName(newAgent));
          return error;
        }} />
    </>
  );
}
