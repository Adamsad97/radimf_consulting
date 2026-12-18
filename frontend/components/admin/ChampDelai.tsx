"use client";

import { useId } from "react";

type Props = {
  libelle: string;
  /** À quoi sert ce délai, en une phrase. */
  aide: string;
  unite: string;
  valeur: string;
  min: number;
  max: number;
  onChange: (valeur: string) => void;
};

/** Un délai : valeur numérique, unité et explication. */
export default function ChampDelai({ libelle, aide, unite, valeur, min, max, onChange }: Props) {
  const id = useId();
  const aideId = useId();

  return (
    <div className="delai">
      <label htmlFor={id} className="recherche-label">
        {libelle}
      </label>
      <p id={aideId} className="hint delai-aide">
        {aide}
      </p>
      <div className="delai-saisie">
        <input id={id} type="number" inputMode="numeric" min={min} max={max} value={valeur}
          aria-describedby={aideId} onChange={(evenement) => onChange(evenement.target.value)} />
        <span>{unite}</span>
      </div>
    </div>
  );
}
