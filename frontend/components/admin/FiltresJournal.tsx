"use client";

import { useId } from "react";
import { libellesPeriodeJournal, libellesTypeAction, type PeriodeJournal, type TypeAction } from "@/lib/journal";

export type Filtres = {
  auteur: string;
  type: TypeAction | "";
  periode: PeriodeJournal;
  recherche: string;
};

type Props = {
  filtres: Filtres;
  auteurs: string[];
  onChange: (filtres: Filtres) => void;
};

/** Filtres du journal, sur une ligne : personne, type d'action, période, recherche (l'ordre se règle avec le bouton de tri). */
export default function FiltresJournal({ filtres, auteurs, onChange }: Props) {
  const ids = { auteur: useId(), type: useId(), periode: useId(), recherche: useId() };
  const changer = (changements: Partial<Filtres>) => onChange({ ...filtres, ...changements });

  return (
    <div className="filtres-journal">
      <div className="filtre">
        <label htmlFor={ids.auteur} className="recherche-label">Personne</label>
        <select id={ids.auteur} value={filtres.auteur} onChange={(evenement) => changer({ auteur: evenement.target.value })}>
          <option value="">Tout le monde</option>
          {auteurs.map((auteur) => (
            <option key={auteur} value={auteur}>
              {auteur}
            </option>
          ))}
        </select>
      </div>
      <div className="filtre">
        <label htmlFor={ids.type} className="recherche-label">Type d&apos;action</label>
        <select id={ids.type} value={filtres.type} onChange={(evenement) => changer({ type: evenement.target.value as Filtres["type"] })}>
          <option value="">Toutes les actions</option>
          {(Object.keys(libellesTypeAction) as TypeAction[]).map((typeAction) => (
            <option key={typeAction} value={typeAction}>
              {libellesTypeAction[typeAction]}
            </option>
          ))}
        </select>
      </div>
      <div className="filtre">
        <label htmlFor={ids.periode} className="recherche-label">Période</label>
        <select id={ids.periode} value={filtres.periode}
          onChange={(evenement) => changer({ periode: evenement.target.value as PeriodeJournal })}>
          {(Object.keys(libellesPeriodeJournal) as PeriodeJournal[]).map((periodePossible) => (
            <option key={periodePossible} value={periodePossible}>
              {libellesPeriodeJournal[periodePossible]}
            </option>
          ))}
        </select>
      </div>
      <div className="filtre">
        <label htmlFor={ids.recherche} className="recherche-label">Rechercher</label>
        <input id={ids.recherche} type="search" placeholder="Bénéficiaire, dossier, compte…" value={filtres.recherche}
          onChange={(evenement) => changer({ recherche: evenement.target.value })} />
      </div>
    </div>
  );
}
