"use client";

import { useId, useState, type FormEvent } from "react";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";
import { formaterDateIso, nouvelIdDossier, type DossierAgent } from "@/lib/dossiers-agent";

type Suivis = DossierAgent["suivis"];

/** Actions de suivi : rappels datés, à cocher une fois faits. */
export default function SectionSuivis({
  suivis,
  modifiable,
  onChange,
}: {
  suivis: Suivis;
  modifiable: boolean;
  onChange: (suivis: Suivis, message: string) => void;
}) {
  const ids = { date: useId(), action: useId() };
  const [date, setDate] = useState("");
  const [action, setAction] = useState("");

  function ajouter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!date || !action.trim()) return;
    onChange([{ id: nouvelIdDossier("s"), date: formaterDateIso(date), action: action.trim(), fait: false }, ...suivis],
      `Action de suivi programmée le ${formaterDateIso(date)}.`);
    setDate("");
    setAction("");
  }

  return (
    <Section titre="Actions de suivi">
      {suivis.length > 0 ? (
        <ul className="demandes">
          {suivis.map((suivi) => (
            <li key={suivi.id} className={suivi.fait ? "demande suivi-fait" : "demande"}>
              <label className="field-check suivi">
                <input type="checkbox" checked={suivi.fait} disabled={!modifiable}
                  onChange={(evenement) => onChange(suivis.map((suiviDeLaListe) => (suiviDeLaListe.id === suivi.id ? { ...suiviDeLaListe, fait: evenement.target.checked } : suiviDeLaListe)),
                    evenement.target.checked ? "Action marquée comme faite." : "Action marquée comme à faire.")} />
                <span>
                  <strong>{suivi.date}</strong> · {suivi.action}
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucune action de suivi.</Vide>
      )}
      {modifiable && (
        <form className="ajout-ligne" onSubmit={ajouter}>
          <label htmlFor={ids.date} className="texte-masque">Date</label>
          <input id={ids.date} type="date" value={date} onChange={(evenement) => setDate(evenement.target.value)} />
          <label htmlFor={ids.action} className="texte-masque">Action</label>
          <input id={ids.action} placeholder="Action (ex. : relancer pour les photos)" value={action}
            onChange={(evenement) => setAction(evenement.target.value)} />
          <button type="submit" className="btn btn-outline">
            + Programmer une action
          </button>
        </form>
      )}
    </Section>
  );
}
