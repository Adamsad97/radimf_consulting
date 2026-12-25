"use client";

import { useId } from "react";
import IconeOeil from "@/components/icones/IconeOeil";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import { formatFileSize } from "@/lib/accepted-documents";
import type { DocumentLocal } from "@/lib/fichiers";
import IconeTrombone from "@/components/icones/IconeTrombone";

type Props = {
  document: DocumentLocal;
  /** Document confidentiel (bénéficiaire) : vérification obligatoire avant l'envoi. */
  confidentiel: boolean;
  verifie: boolean;
  onVerifie: (verifie: boolean) => void;
  onVoir: () => void;
  onRetirer: () => void;
};

/** Pièce jointe choisie dans la rédaction d'un message, avant l'envoi. */
export default function PieceJointeChoisie({ document, confidentiel, verifie, onVerifie, onVoir, onRetirer }: Props) {
  const caseId = useId();
  return (
    <div className="piece-jointe">
      <div className="file">
        <span className="file-infos">
          <span className="file-name"><IconeTrombone className="icon icon-en-ligne" />{document.fichier.name}</span>
          <span className="file-meta">{formatFileSize(document.fichier.size)}</span>
        </span>
        {confidentiel && (
          <button type="button" className="file-action" aria-label={`Voir ${document.fichier.name}`} onClick={onVoir}>
            <IconeOeil />
            <span className="file-action-label">Voir</span>
          </button>
        )}
        <BoutonRetirer description={`le fichier « ${document.fichier.name} »`} onClick={onRetirer} />
      </div>
      {confidentiel && (
        <div className="field-check">
          <input id={caseId} type="checkbox" checked={verifie} onChange={(evenement) => onVerifie(evenement.target.checked)} />
          <label htmlFor={caseId}>
            J&apos;ai vérifié mon document. Je sais qu&apos;une fois envoyé, je ne pourrai plus le consulter.
          </label>
        </div>
      )}
    </div>
  );
}
