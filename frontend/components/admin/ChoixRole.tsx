"use client";

import { useId } from "react";
import { descriptionsRole, libellesRole, type Role } from "@/lib/comptes";

type Props = {
  valeur: Role;
  /** Le rôle se choisit à la création ; il n'est plus modifiable ensuite. */
  modifiable: boolean;
  onChange: (role: Role) => void;
};

/** Choix du rôle d'un compte : Agent OU Administrateur, jamais les deux. */
export default function ChoixRole({ valeur, modifiable, onChange }: Props) {
  const nom = useId();

  return (
    <fieldset className="permissions">
      <legend className="recherche-label">
        Rôle <span className="required">*</span>
      </legend>
      {!modifiable && (
        <p className="hint">
          Le rôle ne peut pas être modifié. Pour changer de rôle, désactivez ce compte et créez-en un nouveau.
        </p>
      )}
      {(Object.keys(libellesRole) as Role[]).map((role) => {
        const id = `${nom}-${role}`;
        return (
          <div key={role} className="field-check permission">
            <input id={id} type="radio" name={nom} checked={valeur === role} disabled={!modifiable}
              onChange={() => onChange(role)} />
            <label htmlFor={id}>
              <strong>{libellesRole[role]}</strong>
              <span className="file-meta"> · {descriptionsRole[role]}</span>
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}
