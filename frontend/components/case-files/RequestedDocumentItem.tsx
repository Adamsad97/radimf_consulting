"use client";

import { useState } from "react";
import { refuseDocument, saveAgencyCopy, verifyDocument, withdrawDocumentRequest } from "@/app/actions/case-files";
import DocumentForm from "@/components/case-files/DocumentForm";
import RefusalForm from "@/components/case-files/RefusalForm";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import DocumentButton from "@/components/documents/DocumentButton";
import FileButton from "@/components/documents/FileButton";
import Pictogramme from "@/components/icones/Pictogramme";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import Message from "@/components/ui/Message";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { getDocumentUrl, type RequestedDocument } from "@/lib/case-files";
import { createDocumentForm } from "@/lib/document-draft";
import { formatDate, formatDay } from "@/lib/format-date-time";

const statusLabels = {
  awaited: { text: "En attente", className: "pill pill-neutre" },
  received: { text: "À vérifier", className: "pill pill-a-faire" },
  verified: { text: "Vérifié", className: "pill" },
};

type Props = CaseFileSectionProps & { request: RequestedDocument; refusalReasons: string[]; rules: AcceptedDocuments };

/** Une pièce demandée : attendue, elle s'enregistre à l'agence ou se retire ; reçue, elle se consulte, se valide ou se refuse. */
export default function RequestedDocumentItem({ caseFile, isEditable, feedback, request, refusalReasons, rules }: Props) {
  const { id: requestId, name, status, document, refusalReason, reminderDay } = request;
  const [openedForm, setOpenedForm] = useState<"agency-copy" | "refusal" | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const receivedDocument = status === "awaited" ? null : document;
  const canCheck = isEditable && status === "received";

  /** Le formulaire ouvert se ferme si l'action réussit. */
  async function run(action: () => Promise<string | null>, successText: string) {
    if (await feedback.run(action, successText)) setOpenedForm(null);
  }
  function saveCopy(file: File) {
    setFileError(null);
    return run(() => saveAgencyCopy(caseFile.id, requestId, receivedDocument !== null, createDocumentForm(file)), receivedDocument
      ? `Copie de « ${name} » remplacée par « ${file.name} ».`
      : `« ${name} » enregistrée comme reçue à l'agence. Vérifiez-la pour la valider.`);
  }
  const checkButtons = (close?: () => void) => canCheck && (
    <>
      <button type="button" className="file-action" disabled={feedback.isRunning}
        onClick={() => { close?.(); run(() => verifyDocument(caseFile.id, requestId), `« ${name} » vérifiée.`); }}>
        <Pictogramme nom="coche" className="icon" />
        Valider
      </button>
      <button type="button" className="file-action file-action-danger" onClick={() => { close?.(); setOpenedForm("refusal"); }}>
        Refuser
      </button>
    </>
  );

  return (
    <li className="demande piece">
      <span className="file-infos">
        <span className="file-name">{name}</span>
        <span className="file-meta">
          Étape : {caseFile.steps.find(({ id }) => id === request.stepId)?.title ?? "—"} ·{" "}
          {receivedDocument
            ? `Reçue le ${formatDate(receivedDocument.receivedAt)}${receivedDocument.channel === "agency" ? " à l'agence" : ""}${receivedDocument.isFileAvailable ? "" : " (fichier supprimé)"}`
            : `Pas encore reçue${reminderDay && isEditable ? `, relance le ${formatDay(reminderDay)}` : ""}`}
        </span>
        {status === "awaited" && refusalReason && (
          <span className="piece-motif">Refusée : {refusalReason}. En attente d&apos;un nouvel envoi.</span>
        )}
      </span>
      <span className={statusLabels[status].className}>{statusLabels[status].text}</span>

      {isEditable && status === "awaited" && openedForm !== "agency-copy" && (
        <span className="piece-actions">
          <button type="button" className="file-action" onClick={() => setOpenedForm("agency-copy")}>
            <Pictogramme nom="reception" className="icon" />
            Reçue à l&apos;agence
          </button>
          {/* Une demande déjà suivie d'un envoi, même refusé, reste dans le dossier. */}
          {!document && (
            <BoutonRetirer description={`la demande « ${name} »`} consequence="Le document ne sera plus demandé au bénéficiaire."
              onClick={() => run(() => withdrawDocumentRequest(caseFile.id, requestId), `Demande « ${name} » retirée.`)} />
          )}
        </span>
      )}
      {isEditable && status === "awaited" && openedForm === "agency-copy" && (
        <DocumentForm hint={`« ${name} » apporté à l'agence : joignez sa copie numérisée.`} chooseText="Joindre la copie numérisée" saveText="Enregistrer la réception"
          rules={rules} isSaving={feedback.isRunning} onCancel={() => setOpenedForm(null)} onSave={saveCopy} />
      )}

      {/* Le document reçu s'ouvre toujours (pièce vérifiée, dossier clôturé, dossier partagé pour avis) ;
          seul l'agent d'un dossier en cours le valide ou le refuse. */}
      {receivedDocument && (receivedDocument.isFileAvailable || canCheck) && openedForm !== "refusal" && (
        <span className="piece-actions">
          {receivedDocument.isFileAvailable && (
            <DocumentButton name={name} url={getDocumentUrl(caseFile.id, receivedDocument.id)} mediaType={receivedDocument.mediaType} actions={checkButtons} />
          )}
          {canCheck && receivedDocument.channel === "agency" && (
            <FileButton rules={rules} isDisabled={feedback.isRunning} onChoose={saveCopy} onError={setFileError}>Remplacer le fichier</FileButton>
          )}
          {checkButtons()}
        </span>
      )}
      {fileError && <Message type="erreur">{fileError}</Message>}
      {canCheck && openedForm === "refusal" && (
        <RefusalForm reasons={refusalReasons} isSaving={feedback.isRunning} onCancel={() => setOpenedForm(null)}
          onRefuse={(reason) => run(() => refuseDocument(caseFile.id, requestId, reason), `« ${name} » refusée (${reason}). Le bénéficiaire est invité à la renvoyer.`)} />
      )}
    </li>
  );
}
