"use client";

import { useState, type ReactNode } from "react";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";

type DemandeConfirmation = {
  titre: string;
  /** Ce qui va se passer (conséquences). */
  texte?: ReactNode;
  libelleConfirmer: string;
  caseAConfirmer: string;
  /** Rouge par défaut ; false pour une action non destructive (réactiver…). */
  danger?: boolean;
  action: () => void;
};

/**
 * Confirmation d'une action sensible en une ligne : `confirmation.demander({ titre, …, action })`,
 * et `{confirmation.fenetre}` placé une fois dans le composant.
 */
export function useConfirmation() {
  const [demande, setDemande] = useState<DemandeConfirmation | null>(null);
  return {
    demander: setDemande,
    fenetre: (
      <FenetreConfirmation ouvert={demande !== null} titre={demande?.titre ?? ""} libelleConfirmer={demande?.libelleConfirmer ?? ""}
        caseAConfirmer={demande?.caseAConfirmer ?? ""} danger={demande?.danger ?? true}
        onFermer={() => setDemande(null)} onConfirmer={() => { demande?.action(); setDemande(null); }}>
        {demande?.texte && <p>{demande.texte}</p>}
      </FenetreConfirmation>
    ),
  };
}
