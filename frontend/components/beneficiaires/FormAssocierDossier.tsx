"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import { dossiersAssociables, prochaineReference, type DossierResume } from "@/lib/fiche-beneficiaire";
import { useTypesDossier } from "@/lib/types-dossier-memoire";

type Props = {
  /** Références déjà associées (exclues de la liste). */
  dejaAssocies: string[];
  onAssocier: (dossier: DossierResume, nouveau: boolean) => void;
  onAnnuler: () => void;
};

/** Associer le bénéficiaire à un dossier existant, ou ouvrir un nouveau dossier. */
export default function FormAssocierDossier({ dejaAssocies, onAssocier, onAnnuler }: Props) {
  const ids = { existant: useId(), type: useId() };
  const disponibles = dossiersAssociables().filter((dossier) => !dejaAssocies.includes(dossier.reference));
  const [mode, setMode] = useState<"existant" | "nouveau">(disponibles.length ? "existant" : "nouveau");
  const [reference, setReference] = useState(disponibles[0]?.reference ?? "");
  // Types de dossier définis par l'administrateur (Paramétrage › Étapes des dossiers).
  const typesDossier = useTypesDossier().map((typeDossier) => typeDossier.nom);
  const [type, setType] = useState(typesDossier[0] ?? "");

  function associer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "existant") {
      const dossier = disponibles.find((dossierDeLaListe) => dossierDeLaListe.reference === reference);
      if (dossier) onAssocier(dossier, false);
      return;
    }
    onAssocier({ reference: prochaineReference(), titre: type, statut: "en-cours" }, true);
  }

  return (
    <form className="form-ligne form-colonne" onSubmit={associer}>
      <div className="onglets" role="radiogroup" aria-label="Type d'association">
        {(["existant", "nouveau"] as const).map((modePossible) => (
          <label key={modePossible} className={mode === modePossible ? "onglet onglet-actif" : "onglet"}>
            <input type="radio" name="mode-dossier" className="texte-masque" checked={mode === modePossible}
              disabled={modePossible === "existant" && disponibles.length === 0} onChange={() => setMode(modePossible)} />
            {modePossible === "existant" ? "Dossier existant" : "Nouveau dossier"}
          </label>
        ))}
      </div>

      {mode === "existant" ? (
        <Champ id={ids.existant} label="Dossier" requis>
          <select id={ids.existant} value={reference} onChange={(evenement) => setReference(evenement.target.value)}>
            {disponibles.map((dossier) => (
              <option key={dossier.reference} value={dossier.reference}>
                {dossier.reference} · {dossier.titre}
              </option>
            ))}
          </select>
        </Champ>
      ) : (
        <Champ id={ids.type} label="Type de dossier" requis>
          <select id={ids.type} value={type} onChange={(evenement) => setType(evenement.target.value)}>
            {typesDossier.map((typeDossier) => (
              <option key={typeDossier}>{typeDossier}</option>
            ))}
          </select>
        </Champ>
      )}

      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onAnnuler}>
          Annuler
        </button>
        <button type="submit" className="btn">
          {mode === "existant" ? "Associer" : "Ouvrir le dossier"}
        </button>
      </div>
    </form>
  );
}
