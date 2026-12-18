"use client";

import { useId } from "react";
import { invitationValide, type Invitation } from "@/lib/invitation";

type Props = {
  valeur: Invitation;
  /** Coordonnées saisies : invitation seulement avec une adresse e-mail. */
  coordonnees: { email: string };
  onChange: (valeur: Invitation) => void;
};

/** Invitation facultative à créer un compte, par e-mail. */
export default function ChoixInvitation({ valeur, coordonnees, onChange }: Props) {
  const nom = useId();
  const choix = invitationValide(valeur, coordonnees);
  const emailRenseigne = coordonnees.email.trim() !== "";
  const options: { id: Invitation; libelle: string; aide?: string; desactive?: boolean }[] = [
    { id: "aucune", libelle: "Ne pas inviter pour l'instant" },
    {
      id: "email",
      libelle: "Par e-mail",
      aide: emailRenseigne ? undefined : "renseignez d'abord l'adresse e-mail",
      desactive: !emailRenseigne,
    },
  ];

  return (
    <fieldset className="permissions">
      <legend className="recherche-label">Inviter cette personne à créer son compte (facultatif)</legend>
      {options.map((option) => {
        const id = `${nom}-${option.id}`;
        return (
          <div key={option.id} className="field-check permission">
            <input id={id} type="radio" name={nom} checked={choix === option.id} disabled={option.desactive}
              onChange={() => onChange(option.id)} />
            <label htmlFor={id}>
              {option.libelle}
              {option.aide && <span className="file-meta"> · {option.aide}</span>}
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}
