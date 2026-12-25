"use client";

import { useState, type ReactNode } from "react";
import DocumentPreview from "@/components/documents/DocumentPreview";
import FileButton from "@/components/documents/FileButton";
import IconeTrombone from "@/components/icones/IconeTrombone";
import Pictogramme from "@/components/icones/Pictogramme";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import type { DocumentDraft } from "@/lib/document-draft";

type Props = {
  draft: DocumentDraft | null;
  /** Libellé du bouton tant qu'aucun fichier n'est choisi. */
  chooseText: string;
  rules: AcceptedDocuments;
  isSending: boolean;
  onChoose: (file: File) => void;
  onError: (error: string) => void;
  onSend: (draft: DocumentDraft) => void;
  /** Bouton ajouté avant « Envoyer ». */
  children?: ReactNode;
};

/** Joindre un fichier, puis Voir / Remplacer avant d'« Envoyer » (un document envoyé ne peut plus être ouvert). */
export default function DraftActions({ draft, chooseText, rules, isSending, onChoose, onError, onSend, children }: Props) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  return (
    <span className="piece-actions">
      {draft?.isPreviewable && (
        <button type="button" className="file-action" onClick={() => setIsPreviewOpen(true)}>
          Voir
        </button>
      )}
      <FileButton rules={rules} isDisabled={isSending} onChoose={onChoose} onError={onError}>
        {draft ? "Remplacer" : <><IconeTrombone />{chooseText}</>}
      </FileButton>
      {draft && (
        <>
          {children}
          <button type="button" className="file-action" disabled={isSending} onClick={() => onSend(draft)}>
            <Pictogramme nom="coche" className="icon" />
            {isSending ? "Envoi en cours…" : "Envoyer"}
          </button>
        </>
      )}
      <DocumentPreview document={isPreviewOpen ? draft : null} onClose={() => setIsPreviewOpen(false)} />
    </span>
  );
}
