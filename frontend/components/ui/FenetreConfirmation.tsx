"use client";

import { useId, useState, type ReactNode } from "react";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import Fenetre from "@/components/ui/Fenetre";
import { guillemetsInsecables } from "@/lib/texte";

type Props = {
  ouvert: boolean;
  titre: string;
  children?: ReactNode;
  libelleConfirmer: string;
  /** Case à cocher obligatoire avant de confirmer (« Je confirme la suppression de… »). */
  caseAConfirmer: string;
  /** Action destructive : bouton de confirmation en rouge. */
  danger?: boolean;
  onConfirmer: () => void;
  onFermer: () => void;
};

/** Fenêtre de confirmation d'une action sensible : rappel de ce qui va se passer, case à cocher, puis bouton. */
export default function FenetreConfirmation({ ouvert, titre, children, libelleConfirmer, caseAConfirmer, danger = false, onConfirmer, onFermer }: Props) {
  const titreId = useId();
  const [coche, setCoche] = useState(false);
  // La case se décoche à chaque fermeture : la prochaine confirmation repart de zéro.
  const fermer = () => { setCoche(false); onFermer(); };
  return (
    <Fenetre ouvert={ouvert} onFermer={fermer} titreId={titreId}>
      <h2 id={titreId}>{guillemetsInsecables(titre)}</h2>
      {children}
      <CaseConfirmation libelle={guillemetsInsecables(caseAConfirmer)} coche={coche} onChange={setCoche} />
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={fermer}>Annuler</button>
        <button type="button" className={danger ? "btn btn-danger" : "btn"} disabled={!coche} onClick={() => { setCoche(false); onConfirmer(); }}>
          {libelleConfirmer}
        </button>
      </div>
    </Fenetre>
  );
}
