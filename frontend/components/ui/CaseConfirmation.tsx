"use client";

import { useId } from "react";

type Props = {
  /** « Je confirme l'annulation de ce rendez-vous » : ce que la personne s'apprête à faire, en clair. */
  libelle: string;
  coche: boolean;
  onChange: (coche: boolean) => void;
};

/**
 * Case à cocher obligatoire avant une action sensible (annuler, supprimer, retirer, désactiver, réactiver, suspendre, bloquer…) :
 * le bouton de l'action reste désactivé tant qu'elle n'est pas cochée.
 */
export default function CaseConfirmation({ libelle, coche, onChange }: Props) {
  const id = useId();
  return (
    <div className="field-check case-confirmation">
      <input id={id} type="checkbox" checked={coche} onChange={(evenement) => onChange(evenement.target.checked)} />
      <label htmlFor={id}>{libelle}</label>
    </div>
  );
}
