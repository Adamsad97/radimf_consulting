"use client";

import { useState, type ReactNode } from "react";
import ApercuDocument from "@/components/depot/ApercuDocument";
import IconeOeil from "@/components/icones/IconeOeil";

/** Formats que le navigateur sait afficher ; les autres (Word, HEIC) se téléchargent. */
const previewableMediaTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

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
  if (!previewableMediaTypes.includes(mediaType)) return <a href={url} download className="file-action" aria-label={`Télécharger ${name}`}>Télécharger</a>;
  return (
    <>
      <button type="button" className="file-action" onClick={() => setIsOpen(true)} aria-label={`Voir ${name}`}>
        <IconeOeil />
        <span className="file-action-label">Voir</span>
      </button>
      <ApercuDocument document={isOpen ? { nom: name, url, estImage: mediaType.startsWith("image/") } : null} actions={actions?.(close)} onFermer={close} />
    </>
  );
}
