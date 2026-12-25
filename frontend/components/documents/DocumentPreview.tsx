"use client";

import Image from "next/image";
import { useId, type ReactNode } from "react";
import Fenetre from "@/components/ui/Fenetre";

export type PreviewedDocument = { name: string; url: string; isImage: boolean };

type Props = {
  /** Document à afficher ; nul : fenêtre fermée. */
  document: PreviewedDocument | null;
  /** Boutons placés à côté de « Fermer » (ex. : Valider, Refuser). */
  actions?: ReactNode;
  onClose: () => void;
};

/** Fenêtre d'aperçu d'un document, dans le site (sans nouvel onglet). */
export default function DocumentPreview({ document, actions, onClose }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={document !== null} onFermer={onClose} titreId={titleId} className="preview">
      {document && (
        <>
          <div className="preview-head">
            <span id={titleId} className="preview-title">{document.name}</span>
            <span className="preview-actions">
              {actions}
              <button type="button" className="file-action" onClick={onClose}>Fermer</button>
            </span>
          </div>
          <div className="preview-body">
            {/* « unoptimized » : une pièce privée se lit avec la session du visiteur, que l'optimiseur d'images n'a pas. */}
            {document.isImage ? (
              <Image src={document.url} alt={`Aperçu de ${document.name}`} fill unoptimized className="preview-image" />
            ) : (
              <iframe src={document.url} title={`Aperçu de ${document.name}`} className="preview-frame" />
            )}
          </div>
        </>
      )}
    </Fenetre>
  );
}
