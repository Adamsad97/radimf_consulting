"use client";

import { useId } from "react";
import { staffRoles, type StaffRole } from "@/lib/staff-accounts";

type Props = {
  value: StaffRole;
  /** Le rôle se choisit à la création ; il n'est plus modifiable ensuite. */
  isEditable: boolean;
  onChange: (role: StaffRole) => void;
};

/** Choix du rôle d'un compte : Agent OU Administrateur, jamais les deux. */
export default function RoleField({ value, isEditable, onChange }: Props) {
  const groupName = useId();

  return (
    <fieldset className="permissions">
      <legend className="recherche-label">
        Rôle <span className="required">*</span>
      </legend>
      {!isEditable && (
        <p className="hint">
          Le rôle ne peut pas être modifié. Pour changer de rôle, désactivez ce compte et créez-en un nouveau.
        </p>
      )}
      {(Object.keys(staffRoles) as StaffRole[]).map((role) => {
        const inputId = `${groupName}-${role}`;
        return (
          <div key={role} className="field-check permission">
            <input id={inputId} type="radio" name={groupName} checked={value === role} disabled={!isEditable}
              onChange={() => onChange(role)} />
            <label htmlFor={inputId}>
              <strong>{staffRoles[role].label}</strong>
              <span className="file-meta"> · {staffRoles[role].description}</span>
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}
