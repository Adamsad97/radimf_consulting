"use client";

import { useState } from "react";
import FormAssocierDossier from "@/components/beneficiaires/FormAssocierDossier";
import Vide from "@/components/ui/Vide";
import type { DossierResume } from "@/lib/fiche-beneficiaire";

type Props = {
  dossiers: DossierResume[];
  onAssocier: (dossier: DossierResume, nouveau: boolean) => void;
};

/** Dossiers du bénéficiaire, avec association à un dossier. */
export default function DossiersBeneficiaire({ dossiers, onAssocier }: Props) {
  const [formulaire, setFormulaire] = useState(false);

  return (
    <>
      {dossiers.length > 0 ? (
        <ul className="demandes">
          {dossiers.map((dossier) => (
            <li key={dossier.reference} className="demande">
              <span>
                <strong>{dossier.reference}</strong> · {dossier.titre}
              </span>
              <span className={dossier.statut === "en-cours" ? "pill" : "pill pill-neutre"}>
                {dossier.statut === "en-cours" ? "En cours" : "Clôturé"}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun dossier pour le moment.</Vide>
      )}

      {formulaire ? (
        <FormAssocierDossier
          dejaAssocies={dossiers.map((dossier) => dossier.reference)}
          onAnnuler={() => setFormulaire(false)}
          onAssocier={(dossier, nouveau) => {
            onAssocier(dossier, nouveau);
            setFormulaire(false);
          }}
        />
      ) : (
        <button type="button" className="btn btn-outline" onClick={() => setFormulaire(true)}>
          Associer à un dossier
        </button>
      )}
    </>
  );
}
