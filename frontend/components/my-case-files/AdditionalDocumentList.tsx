"use client";

import { useState } from "react";
import { sendMyDocument } from "@/app/actions/my-case-files";
import { useDocumentDraft } from "@/components/documents/useDocumentDraft";
import IconeTrombone from "@/components/icones/IconeTrombone";
import Pictogramme from "@/components/icones/Pictogramme";
import DraftActions from "@/components/my-case-files/DraftActions";
import Message from "@/components/ui/Message";
import { formatFileSize, type AcceptedDocuments } from "@/lib/accepted-documents";
import { createDocumentForm, type DocumentDraft } from "@/lib/document-draft";
import { formatDate } from "@/lib/format-date-time";
import type { MyCaseFile } from "@/lib/my-case-files";

type Props = { caseFileId: string; documents: MyCaseFile["additionalDocuments"]; canSend: boolean; rules: AcceptedDocuments };

/** Documents complémentaires : facultatifs, envoyés à l'initiative du bénéficiaire. */
export default function AdditionalDocumentList({ caseFileId, documents, canSend, rules }: Props) {
  const { draft, choose, clear } = useDocumentDraft();
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function send({ file }: DocumentDraft) {
    setIsSending(true);
    const sendError = await sendMyDocument(caseFileId, createDocumentForm(file));
    if (sendError === null) clear();
    setError(sendError);
    setIsSending(false);
  }

  return (
    <ul className="demandes grouped-rows">
      {documents.map(({ id, name, sentAt }) => (
        <li key={id} className="demande">
          <span className="document-icon document-icon-received" aria-hidden="true">
            <Pictogramme nom="horloge" className="document-icon-image" />
          </span>
          <span className="file-infos">
            <span className="file-name">{name}</span>
            <span className="file-meta">Envoyé le {formatDate(sentAt)}</span>
          </span>
          <span className="pill pill-neutre">Reçu</span>
        </li>
      ))}
      {canSend && (
        <li className={draft ? "demande" : "demande added-row"}>
          <span className="file-infos">
            {draft && (
              <>
                <span className="file-name"><IconeTrombone className="icon icon-en-ligne" />{draft.name}</span>
                <span className="file-meta">{formatFileSize(draft.file.size)}</span>
              </>
            )}
          </span>
          <DraftActions draft={draft} chooseText="Ajouter un document" rules={rules} isSending={isSending} onError={setError} onSend={send}
            onChoose={(file) => { choose(file); setError(null); }}>
            <button type="button" className="file-action" disabled={isSending} onClick={() => { clear(); setError(null); }}>
              Annuler
            </button>
          </DraftActions>
          {error && <Message type="erreur">{error}</Message>}
        </li>
      )}
    </ul>
  );
}
