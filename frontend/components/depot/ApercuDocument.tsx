"use client";

import Image from "next/image";
import { useId, type ReactNode } from "react";
import Fenetre from "@/components/ui/Fenetre";
import type { DocumentAffiche } from "@/lib/fichiers";

type Props = {
  /** Document à afficher ; null = fenêtre fermée. */
  document: DocumentAffiche | null;
  /** Boutons placés à côté de « Fermer » (ex. : Valider, Refuser). */
  actions?: ReactNode;
  onFermer: () => void;
};

/** Fenêtre d'aperçu d'un document, dans le site (sans nouvel onglet). */
export default function ApercuDocument({ document, actions, onFermer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={document !== null} onFermer={onFermer} titreId={titreId} className="preview">
      {document && (
        <>
          <div className="preview-head">
            <span id={titreId} className="preview-title">{document.nom}</span>
            <span className="preview-actions">
              {actions}
              <button type="button" className="file-action" onClick={onFermer}>Fermer</button>
            </span>
          </div>
          <div className="preview-body">
            {document.estImage ? (
              <Image src={document.url} alt={`Aperçu de ${document.nom}`} fill sizes="(max-width: 850px) 100vw, 900px" className="preview-image" />
            ) : (
              <iframe src={document.url} title={`Aperçu de ${document.nom}`} className="preview-frame" />
            )}
          </div>
        </>
      )}
    </Fenetre>
  );
}
