"use client";

import { useId, useState, type KeyboardEvent } from "react";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import { normaliser } from "@/lib/texte";

type Props = {
  titreEtape: string;
  pieces: string[];
  onChange: (pieces: string[]) => void;
};

/** Pièces habituellement demandées à une étape (volet repliable). */
export default function PiecesEtape({ titreEtape, pieces, onChange }: Props) {
  const champId = useId();
  const [nouvelle, setNouvelle] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  function ajouter() {
    const nom = nouvelle.trim();
    if (!nom) return;
    if (pieces.some((piece) => normaliser(piece) === normaliser(nom))) return setErreur("Cette pièce est déjà prévue.");
    onChange([...pieces, nom]);
    setNouvelle("");
  }

  // Pas de formulaire imbriqué : Entrée ajoute la pièce.
  function surTouche(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      ajouter();
    }
  }

  return (
    <details className="pieces-etape">
      <summary>Pièces attendues ({pieces.length})</summary>
      {pieces.length > 0 ? (
        <ul className="pieces-etape-liste">
          {pieces.map((piece) => (
            <li key={piece} className="pieces-etape-piece">
              <span>{piece}</span>
              <BoutonRetirer description={`la pièce « ${piece} » de l'étape « ${titreEtape} »`}
                onClick={() => onChange(pieces.filter((pieceDeLaListe) => pieceDeLaListe !== piece))} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">Aucune pièce prévue à cette étape.</p>
      )}
      <div className="ajout-ligne">
        <label htmlFor={champId} className="texte-masque">Pièce attendue à l&apos;étape « {titreEtape} »</label>
        <input id={champId} placeholder="Ex. : Dernier avis d'imposition" value={nouvelle} onKeyDown={surTouche}
          onChange={(evenement) => { setNouvelle(evenement.target.value); setErreur(null); }} />
        <button type="button" className="file-action" onClick={ajouter}>
          + Ajouter la pièce
        </button>
      </div>
      {erreur && <p className="form-error" role="alert">{erreur}</p>}
    </details>
  );
}
