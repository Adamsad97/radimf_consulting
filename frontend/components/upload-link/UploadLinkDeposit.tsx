"use client";

import { useState } from "react";
import { finishLinkUpload, sendLinkDocument, type UploadAccess } from "@/app/actions/upload-links";
import DocumentSendForm from "@/components/documents/DocumentSendForm";
import LinkCodeForm from "@/components/upload-link/LinkCodeForm";
import SentConfirmation from "@/components/upload-link/SentConfirmation";
import LigneInfo from "@/components/ui/LigneInfo";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { createDocumentForm } from "@/lib/document-draft";
import { formatDate, formatDateTime } from "@/lib/format-date-time";

type Props = { token: string; caseFileReference: string; expiresAt: string; maskedEmail: string; rules: AcceptedDocuments };

/** Parcours du lien d'envoi sécurisé : code de vérification, dépôt, confirmation. */
export default function UploadLinkDeposit({ token, caseFileReference, expiresAt, maskedEmail, rules }: Props) {
  const [access, setAccess] = useState<UploadAccess | null>(null);
  const [confirmation, setConfirmation] = useState<{ names: string[]; sentAt: string } | null>(null);
  if (confirmation) return <SentConfirmation {...confirmation} />;

  return (
    <div className="booking">
      <LigneInfo label="Dossier">
        <strong>{caseFileReference}</strong>
      </LigneInfo>
      <LigneInfo label="Lien valable jusqu'au">
        <strong>{formatDate(expiresAt)}</strong>
      </LigneInfo>

      {access ? (
        <div className="code-step">
          <h2>{access.requestedDocuments.length > 0 ? "Pièces demandées" : "Vos documents"}</h2>
          {access.requestedDocuments.length > 0 && (
            <ul className="requested-names">
              {access.requestedDocuments.map(({ id, name }) => <li key={id}>{name}</li>)}
            </ul>
          )}
          <DocumentSendForm rules={rules} requestedDocuments={access.requestedDocuments}
            onSend={(file, requestedDocumentId) => sendLinkDocument(access.accessToken, createDocumentForm(file, requestedDocumentId))}
            onFinish={async (names) => {
              const error = await finishLinkUpload(access.accessToken);
              if (error === null) setConfirmation({ names, sentAt: formatDateTime(new Date().toISOString()) });
              return error;
            }} />
        </div>
      ) : <LinkCodeForm token={token} maskedEmail={maskedEmail} onVerified={setAccess} />}
    </div>
  );
}
