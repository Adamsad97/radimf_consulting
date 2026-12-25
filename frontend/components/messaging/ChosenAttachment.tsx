"use client";

import { useId, useState } from "react";
import DocumentPreview from "@/components/documents/DocumentPreview";
import IconeOeil from "@/components/icones/IconeOeil";
import IconeTrombone from "@/components/icones/IconeTrombone";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import { formatFileSize } from "@/lib/accepted-documents";
import type { DocumentDraft } from "@/lib/document-draft";

type Props = {
  draft: DocumentDraft;
  /** Document d'un bénéficiaire : vérification obligatoire avant l'envoi. */
  isConfidential: boolean;
  isChecked: boolean;
  onCheck: (isChecked: boolean) => void;
  onRemove: () => void;
};

/** Pièce jointe choisie dans la rédaction d'un message, avant l'envoi. */
export default function ChosenAttachment({ draft, isConfidential, isChecked, onCheck, onRemove }: Props) {
  const checkboxId = useId();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  return (
    <div className="chosen-attachment">
      <div className="file">
        <span className="file-infos">
          <span className="file-name"><IconeTrombone className="icon icon-en-ligne" />{draft.name}</span>
          <span className="file-meta">{formatFileSize(draft.file.size)}</span>
        </span>
        {draft.isPreviewable && (
          <button type="button" className="file-action" aria-label={`Voir ${draft.name}`} onClick={() => setIsPreviewOpen(true)}>
            <IconeOeil />
            <span className="file-action-label">Voir</span>
          </button>
        )}
        <BoutonRetirer description={`le fichier « ${draft.name} »`} onClick={onRemove} />
      </div>
      {isConfidential && (
        <div className="field-check">
          <input id={checkboxId} type="checkbox" checked={isChecked} onChange={(event) => onCheck(event.target.checked)} />
          <label htmlFor={checkboxId}>
            J&apos;ai vérifié mon document. Je sais qu&apos;une fois envoyé, je ne pourrai plus le consulter.
          </label>
        </div>
      )}
      <DocumentPreview document={isPreviewOpen ? draft : null} onClose={() => setIsPreviewOpen(false)} />
    </div>
  );
}
