"use client";

import Interrupteur from "@/components/ui/Interrupteur";
import { administratorPermissions, agentPermissions, staffRoles, type AgentPermission, type StaffRole } from "@/lib/staff-accounts";

type Props = {
  role: StaffRole;
  permissions: AgentPermission[];
  onChange: (permissions: AgentPermission[]) => void;
};

const switchStates = { actif: "Autorisé", inactif: "Non autorisé" };

/** Permissions du rôle : un administrateur les a toutes (interrupteurs verrouillés) ; celles d'un agent se choisissent. */
export default function PermissionFields({ role, permissions, onChange }: Props) {
  return (
    <fieldset className="permissions">
      <legend className="recherche-label">Permissions ({staffRoles[role].label.toLowerCase()})</legend>
      {role === "administrator" ? (
        <>
          <p className="hint">Un administrateur dispose automatiquement de toutes les permissions.</p>
          {administratorPermissions.map(({ id, label, description }) => (
            <Interrupteur key={id} libelle={<strong>{label}</strong>} detail={description} actif desactive etats={switchStates} onChange={() => {}} />
          ))}
        </>
      ) : (
        agentPermissions.map(({ id, label, description }) => (
          <Interrupteur key={id} libelle={<strong>{label}</strong>} detail={description} actif={permissions.includes(id)} etats={switchStates}
            onChange={(isAllowed) => onChange(isAllowed ? [...permissions, id] : permissions.filter((permission) => permission !== id))} />
        ))
      )}
    </fieldset>
  );
}
