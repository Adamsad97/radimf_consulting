"use client";

import { useState, type ReactNode } from "react";
import DocumentPreview from "@/components/documents/DocumentPreview";
import IconeOeil from "@/components/icones/IconeOeil";
import { isPreviewable } from "@/lib/accepted-documents";

type Props = {
  name: string;
  url: string;
  mediaType: string;
  /** Boutons à côté de « Fermer » ; `close` ferme l'aperçu. */
  actions?: (close: () => void) => ReactNode;
};

/** « Voir » : ouvre le document dans l'aperçu du site, sans nouvel onglet, ou « Télécharger » s'il ne peut pas s'afficher. */
export default function DocumentButton({ name, url, mediaType, actions }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  if (!isPreviewable(mediaType)) return <a href={url} download className="file-action" aria-label={`Télécharger ${name}`}>Télécharger</a>;
  return (
    <>
      <button type="button" className="file-action" onClick={() => setIsOpen(true)} aria-label={`Voir ${name}`}>
        <IconeOeil />
        <span className="file-action-label">Voir</span>
      </button>
      <DocumentPreview document={isOpen ? { name, url, isImage: mediaType.startsWith("image/") } : null} actions={actions?.(close)} onClose={close} />
    </>
  );
}
