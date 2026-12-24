"use client";

import { useId, useState, type FormEvent } from "react";
import { useContactDetailsForm } from "@/components/forms/useContactDetailsForm";
import PermissionFields from "@/components/staff-accounts/PermissionFields";
import RoleField from "@/components/staff-accounts/RoleField";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { defaultAgentPermissions, type EditedStaffAccount, type StaffAccountValues, type StaffRole } from "@/lib/staff-accounts";

type Props = {
  /** null : fenêtre fermée ; « new » : création ; sinon : compte à modifier. */
  account: EditedStaffAccount | "new" | null;
  onClose: () => void;
  /** Renvoie un message d'erreur, ou null si le compte est enregistré. */
  onSave: (values: StaffAccountValues) => Promise<string | null>;
};

/** Création ou modification d'un compte : coordonnées, rôle unique, permissions du rôle. */
export default function StaffAccountDialog({ account, onClose, onSave }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={account !== null} onFermer={onClose} titreId={titleId} className="modal modal-large">
      {account && (
        <StaffAccountForm key={account === "new" ? "new" : account.id} titleId={titleId}
          account={account === "new" ? null : account} onClose={onClose} onSave={onSave} />
      )}
    </Fenetre>
  );
}

function StaffAccountForm({ titleId, account, onClose, onSave }: Omit<Props, "account"> & { titleId: string; account: EditedStaffAccount | null }) {
  const form = useContactDetailsForm({
    fieldPrefix: "staff-account",
    initialValues: account ?? {},
    optionalField: "phoneNumber",
    missingText: "Le prénom, le nom et l'adresse e-mail sont obligatoires.",
    examples: { nom: "Nom", prenoms: "Prénom", email: "adresse e-mail de contact" },
  });
  const [role, setRole] = useState<StaffRole>(account?.role ?? "agent");
  const [permissions, setPermissions] = useState(account?.agentPermissions ?? defaultAgentPermissions);
  const [isSaving, setIsSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.validate()) return;
    setIsSaving(true);
    form.setError(await onSave({ ...form.contactDetails, role, agentPermissions: role === "agent" ? permissions : [] }));
    setIsSaving(false);
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2 id={titleId}>{account ? "Modifier le compte" : "Créer un compte"}</h2>
      {account ? (
        <p className="hint">Identifiant de connexion : <strong>{account.maskedStaffCode}</strong> (il ne change jamais ; « Afficher » dans la liste des comptes).</p>
      ) : (
        <p className="hint">
          Un identifiant de connexion unique est généré à la création : 8 chiffres et la première lettre du nom
          (ex. : 12345678D). La personne le reçoit avec
          l&apos;invitation, à son adresse e-mail de contact, pour choisir son mot de passe.
        </p>
      )}
      {form.fields}
      <RoleField value={role} isEditable={!account} onChange={setRole} />
      <PermissionFields role={role} permissions={permissions} onChange={setPermissions} />
      {form.error && <Message type="erreur">{form.error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Annuler
        </button>
        <button type="submit" className="btn" disabled={isSaving}>
          {isSaving ? "Enregistrement…" : account ? "Enregistrer" : "Créer le compte"}
        </button>
      </div>
    </form>
  );
}
