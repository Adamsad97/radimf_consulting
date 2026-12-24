"use client";

import { useId, useState } from "react";
import Vide from "@/components/ui/Vide";
import type { AssignedBeneficiary } from "@/lib/assignments";
import { getFullName } from "@/lib/person";
import { normaliser } from "@/lib/texte";

type Props = {
  beneficiaries: AssignedBeneficiary[];
  selection: Set<string>;
  onSelection: (selection: Set<string>) => void;
};

/** Bénéficiaires du groupe, filtrables, à cocher pour les réaffecter. */
export default function AssignedBeneficiaryList({ beneficiaries, selection, onSelection }: Props) {
  const filterId = useId();
  const selectAllId = useId();
  const [filterText, setFilterText] = useState("");
  const displayedBeneficiaries = beneficiaries.filter((beneficiary) =>
    normaliser(`${getFullName(beneficiary)} ${beneficiary.latestCaseFileReference ?? ""}`).includes(normaliser(filterText)));
  const areAllSelected = displayedBeneficiaries.length > 0 && displayedBeneficiaries.every(({ id }) => selection.has(id));

  function select(ids: string[], isSelected: boolean) {
    const newSelection = new Set(selection);
    ids.forEach((id) => (isSelected ? newSelection.add(id) : newSelection.delete(id)));
    onSelection(newSelection);
  }

  if (beneficiaries.length === 0) return <Vide>Aucun bénéficiaire dans ce groupe.</Vide>;

  return (
    <>
      <label htmlFor={filterId} className="recherche-label">Filtrer la liste</label>
      <input id={filterId} type="search" className="recherche-champ" placeholder="Nom, prénom ou n° de dossier"
        value={filterText} onChange={(event) => setFilterText(event.target.value)} />
      <div className="field-check assignment-select-all">
        <input id={selectAllId} type="checkbox" checked={areAllSelected}
          onChange={(event) => select(displayedBeneficiaries.map(({ id }) => id), event.target.checked)} />
        <label htmlFor={selectAllId}>Tout sélectionner ({displayedBeneficiaries.length})</label>
      </div>
      {displayedBeneficiaries.length > 0 ? (
        <ul className="demandes assignment-list">
          {displayedBeneficiaries.map((beneficiary) => {
            const checkboxId = `${selectAllId}-${beneficiary.id}`;
            return (
              <li key={beneficiary.id} className="demande assignment-row">
                <input id={checkboxId} type="checkbox" checked={selection.has(beneficiary.id)}
                  onChange={(event) => select([beneficiary.id], event.target.checked)} />
                <label htmlFor={checkboxId} className="file-infos">
                  <span className="file-name">{getFullName(beneficiary)}</span>
                  {beneficiary.latestCaseFileReference && <span className="file-meta">Dossier {beneficiary.latestCaseFileReference}</span>}
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucun bénéficiaire ne correspond à « {filterText} ».</Vide>
      )}
    </>
  );
}
