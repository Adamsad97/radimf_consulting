"use client";

import { useState } from "react";
import BoutonFichier from "@/components/ui/BoutonFichier";
import Message from "@/components/ui/Message";
import { formatTaille } from "@/lib/fichiers";
import IconeTrombone from "@/components/icones/IconeTrombone";
import Pictogramme from "@/components/icones/Pictogramme";

type Props = {
  nom: string;
  onAnnuler: () => void;
  /** Copie numérisée obligatoire : sans elle, la réception ne peut pas être enregistrée. */
  onEnregistrer: (copie: File) => void;
};

/**
 * Document apporté en main propre à l'agence (bénéficiaire avec ou sans compte) :
 * l'agent joint sa copie numérisée (remplaçable en cas d'erreur), puis enregistre la réception.
 */
export default function ReceptionAgence({ nom, onAnnuler, onEnregistrer }: Props) {
  const [copie, setCopie] = useState<File | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  function choisir(fichier: File) {
    setCopie(fichier);
    setErreur(null);
  }

  return (
    <div className="piece-refus reception-agence">
      <span className="hint reception-texte">
        « {nom} » apporté à l&apos;agence : joignez sa copie numérisée.
      </span>
      {copie && (
        <span className="file reception-copie">
          <span className="file-infos">
            <span className="file-name"><IconeTrombone className="icon icon-en-ligne" />{copie.name}</span>
            <span className="file-meta">{formatTaille(copie.size)}</span>
          </span>
        </span>
      )}
      <BoutonFichier onChoisir={choisir} onErreur={setErreur}>
        {copie ? "Remplacer le fichier" : <><IconeTrombone />Joindre la copie numérisée</>}
      </BoutonFichier>
      <button type="button" className="file-action" onClick={onAnnuler}>
        Annuler
      </button>
      <button type="button" className="file-action" disabled={!copie} onClick={() => copie && onEnregistrer(copie)}
        title={copie ? undefined : "Joignez d'abord la copie numérisée"}>
        <Pictogramme nom="coche" className="icon" />
        Enregistrer la réception
      </button>
      {erreur && <Message type="erreur">{erreur}</Message>}
    </div>
  );
}
