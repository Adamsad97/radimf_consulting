"use client";

import { useId, useState, type FormEvent } from "react";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";
import { aujourdhuiFormate, nouvelIdDossier, type DossierAgent } from "@/lib/dossiers-agent";

type Observations = DossierAgent["observations"];

/** Observations internes : notes réservées aux agents, jamais visibles par le bénéficiaire. */
export default function SectionObservations({
  observations,
  modifiable,
  onChange,
}: {
  observations: Observations;
  modifiable: boolean;
  onChange: (observations: Observations, message: string) => void;
}) {
  const champId = useId();
  const [texte, setTexte] = useState("");

  function ajouter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!texte.trim()) return;
    onChange([{ id: nouvelIdDossier("o"), date: aujourdhuiFormate(), auteur: "Vous", texte: texte.trim() }, ...observations],
      "Observation interne ajoutée.");
    setTexte("");
  }

  return (
    <Section titre="Observations internes" aide={<><strong>Visibles uniquement par les agents</strong> : le bénéficiaire ne les voit jamais.</>}>
      {observations.length > 0 ? (
        <ul className="observations">
          {observations.map((observation) => (
            <li key={observation.id} className="note observation">
              <span className="observation-date">
                {observation.date} · {observation.auteur} <span className="pill pill-neutre pill-apres">Interne</span>
              </span>
              {observation.texte}
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucune observation.</Vide>
      )}
      {modifiable && (
        <form onSubmit={ajouter}>
          <label htmlFor={champId} className="texte-masque">Nouvelle observation interne</label>
          <textarea id={champId} className="redaction-champ" placeholder="Nouvelle observation interne…" value={texte}
            onChange={(evenement) => setTexte(evenement.target.value)} />
          <button type="submit" className="btn btn-outline">
            + Ajouter l&apos;observation
          </button>
        </form>
      )}
    </Section>
  );
}
