"use client";

import { useId } from "react";
import type { Question } from "@/lib/satisfaction";
import IconeEtoile from "@/components/icones/IconeEtoile";

type Props = { question: Question; valeur: number | string | undefined; onChange: (valeur: number | string) => void };

const NOTES = [1, 2, 3, 4, 5];

/** Une question de l'enquête, selon son type : étoiles, choix unique, oui / non ou réponse écrite. */
export default function ChampQuestion({ question, valeur, onChange }: Props) {
  const nom = useId();
  const obligatoire = question.obligatoire && <span className="required" aria-hidden="true">*</span>;

  if (question.type === "texte") {
    return (
      <div className="field">
        <label htmlFor={nom}>{question.intitule}{!question.obligatoire && " (facultatif)"}{obligatoire}</label>
        <textarea id={nom} rows={3} maxLength={500} value={String(valeur ?? "")} onChange={(evenement) => onChange(evenement.target.value)} />
      </div>
    );
  }

  const options = question.type === "choix" ? question.options : question.type === "oui-non" ? ["Oui", "Non"] : [];
  return (
    <fieldset className={question.type === "note" ? "question etoiles" : "question permissions"}>
      <legend className="recherche-label">{question.intitule}{!question.obligatoire && " (facultatif)"}{obligatoire}</legend>
      {question.type === "note"
        ? NOTES.map((note) => (
            <label key={note} className="etoile">
              <input type="radio" name={nom} checked={valeur === note} className="texte-masque" onChange={() => onChange(note)} />
              <IconeEtoile pleine={typeof valeur === "number" && note <= valeur} />
              <span className="texte-masque">{note} sur 5</span>
            </label>
          ))
        : options.map((option) => (
            <div key={option} className="field-check permission">
              <input id={`${nom}-${option}`} type="radio" name={nom} checked={valeur === option} onChange={() => onChange(option)} />
              <label htmlFor={`${nom}-${option}`}>{option}</label>
            </div>
          ))}
    </fieldset>
  );
}
