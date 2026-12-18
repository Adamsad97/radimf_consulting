"use client";

import Interrupteur from "@/components/ui/Interrupteur";
import { libellesRole, permissionsDuRole, permissionsModifiables, type Permission, type Role } from "@/lib/comptes";

type Props = {
  role: Role;
  valeurs: Permission[];
  onChange: (valeurs: Permission[]) => void;
};

/**
 * Permissions du rôle choisi. Un administrateur les a toutes (cases cochées
 * et verrouillées) ; celles d'un agent se choisissent.
 */
export default function ChoixPermissions({ role, valeurs, onChange }: Props) {
  const modifiables = permissionsModifiables(role);

  return (
    <fieldset className="permissions">
      <legend className="recherche-label">Permissions ({libellesRole[role].toLowerCase()})</legend>
      {!modifiables && <p className="hint">Un administrateur dispose automatiquement de toutes les permissions.</p>}
      {permissionsDuRole[role].map((permission) => {
        return (
          <Interrupteur key={permission.id} libelle={<strong>{permission.libelle}</strong>} detail={permission.detail}
            actif={!modifiables || valeurs.includes(permission.id)} desactive={!modifiables} etats={{ actif: "Autorisé", inactif: "Non autorisé" }}
            onChange={(actif) => onChange(actif ? [...valeurs, permission.id] : valeurs.filter((valeur) => valeur !== permission.id))} />
        );
      })}
    </fieldset>
  );
}
