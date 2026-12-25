import Image from "next/image";
import type { ReactNode } from "react";
import IconeOeil from "@/components/icones/IconeOeil";
import Pictogramme from "@/components/icones/Pictogramme";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import { formatFileSize } from "@/lib/accepted-documents";
import type { DocumentDraft } from "@/lib/document-draft";

type Props = {
  drafts: DocumentDraft[];
  onPreview: (draft: DocumentDraft) => void;
  onRemove: (draft: DocumentDraft) => void;
  /** Champ ajouté sous le nom d'un document. */
  renderField?: (draft: DocumentDraft) => ReactNode;
};

/** Documents à envoyer, avec miniature, taille, « Voir » et « Retirer ». */
export default function DocumentDraftList({ drafts, onPreview, onRemove, renderField }: Props) {
  return (
    <ul className="files" aria-label="Documents à envoyer">
      {drafts.map((draft) => (
        <li key={draft.key} className={renderField ? "file file-with-field" : "file"}>
          <span className="file-thumb">
            {draft.isImage && draft.isPreviewable
              ? <Image src={draft.url} alt="" fill unoptimized className="file-thumb-image" />
              : <Pictogramme nom="document" className="file-thumb-icone" />}
          </span>
          <span className="file-name">{draft.name}</span>
          <span className="file-size">{formatFileSize(draft.file.size)}</span>
          {draft.isPreviewable && (
            <button type="button" className="file-action" aria-label={`Voir ${draft.name}`} onClick={() => onPreview(draft)}>
              <IconeOeil />
              <span className="file-action-label">Voir</span>
            </button>
          )}
          <BoutonRetirer description={`le fichier « ${draft.name} »`} onClick={() => onRemove(draft)} />
          {renderField?.(draft)}
        </li>
      ))}
    </ul>
  );
}
