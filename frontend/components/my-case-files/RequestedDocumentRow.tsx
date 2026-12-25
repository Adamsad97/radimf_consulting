"use client";

import { useState } from "react";
import { sendMyDocument } from "@/app/actions/my-case-files";
import { useDocumentDraft } from "@/components/documents/useDocumentDraft";
import IconeTrombone from "@/components/icones/IconeTrombone";
import Pictogramme from "@/components/icones/Pictogramme";
import DraftActions from "@/components/my-case-files/DraftActions";
import Message from "@/components/ui/Message";
import type { ActionFeedback } from "@/components/ui/useActionFeedback";
import { formatFileSize, type AcceptedDocuments } from "@/lib/accepted-documents";
import { createDocumentForm, type DocumentDraft } from "@/lib/document-draft";
import type { MyRequestedDocument } from "@/lib/my-case-files";

const statuses = {
  awaited: { text: "À envoyer", className: "pill pill-a-faire", icon: "envoi" },
  received: { text: "Reçu", className: "pill pill-neutre", icon: "horloge" },
  verified: { text: "Vérifié", className: "pill", icon: "document-controle" },
} as const;

/** `caseFileTitle` : rappelle la démarche quand la liste en regroupe plusieurs. */
export type CaseFileRequest = MyRequestedDocument & { caseFileId: string; caseFileTitle?: string };
type Props = { request: CaseFileRequest; canSend: boolean; rules: AcceptedDocuments; feedback: ActionFeedback };

/** Un document demandé. S'il est à envoyer, il se joint directement sur la ligne. */
export default function RequestedDocumentRow({ request, canSend, rules, feedback }: Props) {
  const { id, name, refusalReason, caseFileId, caseFileTitle } = request;
  const { draft, choose, clear } = useDocumentDraft();
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const isAwaited = request.status === "awaited";
  const status = statuses[request.status];

  async function send({ file }: DocumentDraft) {
    setIsSending(true);
    if (await feedback.run(() => sendMyDocument(caseFileId, createDocumentForm(file, id)), `« ${name} » envoyé. RADIMF va le vérifier.`)) clear();
    setIsSending(false);
  }

  return (
    <li className="demande">
      <span className={`document-icon document-icon-${request.status}`} aria-hidden="true">
        <Pictogramme nom={status.icon} className="document-icon-image" />
      </span>
      <span className="file-infos">
        <span className="file-name">{name}</span>
        {caseFileTitle && <span className="file-meta">{caseFileTitle}</span>}
        {isAwaited && refusalReason && <span className="piece-motif">Refusé : {refusalReason}. Envoyez-le de nouveau.</span>}
        {draft && (
          <span className="file-meta">
            <IconeTrombone className="icon icon-en-ligne" />{draft.name} · {formatFileSize(draft.file.size)}
          </span>
        )}
      </span>
      <span className={status.className}>{status.text}</span>
      {isAwaited && canSend && (
        <DraftActions draft={draft} chooseText="Joindre" rules={rules} isSending={isSending} onError={setFileError} onSend={send}
          onChoose={(file) => { choose(file); setFileError(null); }} />
      )}
      {fileError && <Message type="erreur">{fileError}</Message>}
    </li>
  );
}
