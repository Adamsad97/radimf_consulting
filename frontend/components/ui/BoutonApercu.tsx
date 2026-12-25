"use client";

import { useState } from "react";
import DocumentPreview from "@/components/documents/DocumentPreview";
import IconeOeil from "@/components/icones/IconeOeil";
import { documentEnLigne } from "@/lib/fichiers";

/** « Voir » : ouvre le document dans l'aperçu du site (sans nouvel onglet), à fermer d'un clic. */
export default function BoutonApercu({ nom, url }: { nom: string; url: string }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <button type="button" className="file-action" onClick={() => setOuvert(true)} aria-label={`Voir ${nom}`}>
        <IconeOeil />
        <span className="file-action-label">Voir</span>
      </button>
      <DocumentPreview document={ouvert ? documentEnLigne(nom, url) : null} onClose={() => setOuvert(false)} />
    </>
  );
}
