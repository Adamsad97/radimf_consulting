"use client";

import { useId, useRef } from "react";
import { apercu, variables as toutesVariables } from "@/lib/modeles-messages";

type Props = {
  libelle: string;
  valeur: string;
  onChange: (valeur: string) => void;
  /** Variables proposées en boutons (insérées à l'endroit du curseur). */
  variables: string[];
  /** Champ d'une ligne (objet d'un e-mail) ou zone de texte. */
  uneLigne?: boolean;
};

/** Texte d'un modèle : saisie, variables à insérer, aperçu avec des valeurs d'exemple. */
export default function ChampModele({ libelle, valeur, onChange, variables, uneLigne = false }: Props) {
  const id = useId();
  const champ = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  const exemple = apercu(valeur);

  function inserer(cle: string) {
    const zoneSaisie = champ.current;
    const debut = zoneSaisie?.selectionStart ?? valeur.length;
    const fin = zoneSaisie?.selectionEnd ?? valeur.length;
    const ajout = `{${cle}}`;
    onChange(valeur.slice(0, debut) + ajout + valeur.slice(fin));
    // Le curseur se replace juste après la variable insérée.
    requestAnimationFrame(() => {
      zoneSaisie?.focus();
      zoneSaisie?.setSelectionRange(debut + ajout.length, debut + ajout.length);
    });
  }

  return (
    <div className="champ-modele">
      <label htmlFor={id} className="recherche-label">
        {libelle}
      </label>
      {uneLigne ? (
        <input id={id} ref={champ} value={valeur} onChange={(evenement) => onChange(evenement.target.value)} />
      ) : (
        <textarea id={id} ref={champ} value={valeur} rows={8} onChange={(evenement) => onChange(evenement.target.value)} />
      )}
      <div className="variables" role="group" aria-label={`Insérer une information dans : ${libelle}`}>
        {variables.map((cle) => (
          <button key={cle} type="button" className="variable" title={toutesVariables.find((variable) => variable.cle === cle)?.description}
            onClick={() => inserer(cle)}>
            {`{${cle}}`}
          </button>
        ))}
      </div>
      <div className="apercu-modele">
        <span className="apercu-modele-titre">Aperçu</span>
        <p>{exemple || "—"}</p>
      </div>
    </div>
  );
}
