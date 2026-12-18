"use client";

import { useId, useState } from "react";
import Vide from "@/components/ui/Vide";
import { nomComplet, type Beneficiaire } from "@/lib/beneficiaires";
import { normaliser } from "@/lib/texte";

type Props = {
  beneficiaires: Beneficiaire[];
  selection: Set<string>;
  onSelection: (selection: Set<string>) => void;
};

/** Bénéficiaires du groupe choisi, filtrables, à cocher pour les réaffecter. */
export default function ListeAffectation({ beneficiaires, selection, onSelection }: Props) {
  const ids = { filtre: useId(), tout: useId() };
  const [filtre, setFiltre] = useState("");
  const terme = normaliser(filtre);
  const affiches = terme
    ? beneficiaires.filter((beneficiaire) => normaliser(`${nomComplet(beneficiaire)} ${beneficiaire.dossier ?? ""}`).includes(terme))
    : beneficiaires;
  const toutCoche = affiches.length > 0 && affiches.every((beneficiaire) => selection.has(beneficiaire.id));

  function basculer(id: string, coche: boolean) {
    const nouvelle = new Set(selection);
    if (coche) nouvelle.add(id);
    else nouvelle.delete(id);
    onSelection(nouvelle);
  }

  function basculerTout(coche: boolean) {
    const nouvelle = new Set(selection);
    affiches.forEach((beneficiaire) => (coche ? nouvelle.add(beneficiaire.id) : nouvelle.delete(beneficiaire.id)));
    onSelection(nouvelle);
  }

  if (beneficiaires.length === 0) return <Vide>Aucun bénéficiaire dans ce groupe.</Vide>;

  return (
    <>
      <label htmlFor={ids.filtre} className="recherche-label">
        Filtrer la liste
      </label>
      <input id={ids.filtre} type="search" className="recherche-champ" placeholder="Nom, prénom ou n° de dossier"
        value={filtre} onChange={(evenement) => setFiltre(evenement.target.value)} />
      <div className="field-check affectation-tout">
        <input id={ids.tout} type="checkbox" checked={toutCoche} onChange={(evenement) => basculerTout(evenement.target.checked)} />
        <label htmlFor={ids.tout}>
          Tout sélectionner ({affiches.length})
        </label>
      </div>
      {affiches.length > 0 ? (
        <ul className="demandes affectation-liste">
          {affiches.map((beneficiaire) => {
            const id = `${ids.tout}-${beneficiaire.id}`;
            return (
              <li key={beneficiaire.id} className="demande affectation-ligne">
                <input id={id} type="checkbox" checked={selection.has(beneficiaire.id)}
                  onChange={(evenement) => basculer(beneficiaire.id, evenement.target.checked)} />
                <label htmlFor={id} className="file-infos">
                  <span className="file-name">{nomComplet(beneficiaire)}</span>
                  {beneficiaire.dossier && <span className="file-meta">Dossier {beneficiaire.dossier}</span>}
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucun bénéficiaire ne correspond à « {filtre} ».</Vide>
      )}
    </>
  );
}
