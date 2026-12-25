"use client";

import { useId, useState } from "react";
import { sendMyDocument } from "@/app/actions/my-case-files";
import DocumentSendForm from "@/components/documents/DocumentSendForm";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { createDocumentForm } from "@/lib/document-draft";
import { nombre } from "@/lib/texte";

/** Documents envoyés sans avoir été demandés, rattachés à une démarche en cours (choisie s'il y en a plusieurs). */
export default function OtherDocumentForm({ caseFiles, rules }: { caseFiles: { id: string; reference: string; title: string }[]; rules: AcceptedDocuments }) {
  const caseFileFieldId = useId();
  const [chosenId, setChosenId] = useState("");
  const [successText, setSuccessText] = useState<string | null>(null);
  const caseFileId = caseFiles.length === 1 ? caseFiles[0].id : chosenId;

  return (
    <>
      {successText && <Message type="succes">{successText}</Message>}
      {caseFiles.length > 1 && (
        <Champ id={caseFileFieldId} label="Démarche concernée" requis>
          <select id={caseFileFieldId} value={chosenId} onChange={(event) => setChosenId(event.target.value)}>
            <option value="" disabled>Choisir une démarche</option>
            {caseFiles.map(({ id, reference, title }) => <option key={id} value={id}>{title} ({reference})</option>)}
          </select>
        </Champ>
      )}
      <DocumentSendForm rules={rules}
        onSend={async (file) => {
          setSuccessText(null);
          return caseFileId ? sendMyDocument(caseFileId, createDocumentForm(file)) : "Choisissez d'abord la démarche concernée.";
        }}
        onFinish={async (names) => {
          setSuccessText(`${nombre(names.length, "document envoyé", "documents envoyés")} à RADIMF.`);
          return null;
        }} />
    </>
  );
}
