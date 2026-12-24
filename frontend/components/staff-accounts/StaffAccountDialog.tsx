"use client";

import { useId, useState, type FormEvent } from "react";
import ChampsCoordonnees from "@/components/formulaires/ChampsCoordonnees";
import PermissionFields from "@/components/staff-accounts/PermissionFields";
import RoleField from "@/components/staff-accounts/RoleField";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { defaultAgentPermissions, type EditedStaffAccount, type StaffAccountValues, type StaffRole } from "@/lib/staff-accounts";
import { aDesErreurs, erreursFormat } from "@/lib/validation";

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
  // Noms des champs partagés avec les formulaires publics, pas encore passés en anglais.
  const [contactDetails, setContactDetails] = useState({
    prenoms: account?.firstName ?? "",
    nom: account?.lastName ?? "",
    email: account?.email ?? "",
    telephone: account?.phoneNumber ?? "",
  });
  const [role, setRole] = useState<StaffRole>(account?.role ?? "agent");
  const [permissions, setPermissions] = useState(account?.agentPermissions ?? defaultAgentPermissions);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ReturnType<typeof erreursFormat>>();
  const [isSaving, setIsSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contactDetails.prenoms.trim() || !contactDetails.nom.trim() || !contactDetails.email.trim()) {
      return setError("Le prénom, le nom et l'adresse e-mail sont obligatoires.");
    }
    const formatErrors = erreursFormat(contactDetails);
    setFieldErrors(formatErrors);
    if (aDesErreurs(formatErrors)) return setError("Corrigez les champs signalés en rouge.");
    setIsSaving(true);
    setError(await onSave({
      firstName: contactDetails.prenoms.trim(),
      lastName: contactDetails.nom.trim(),
      email: contactDetails.email.trim(),
      phoneNumber: contactDetails.telephone.trim(),
      role,
      agentPermissions: role === "agent" ? permissions : [],
    }));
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
      <ChampsCoordonnees
        erreurs={fieldErrors}
        prefixe="staff-account"
        valeurs={contactDetails}
        facultatifs={["telephone"]}
        exemples={{ nom: "Nom", prenoms: "Prénom", email: "adresse e-mail de contact" }}
        onChange={(fieldName, value) => {
          setContactDetails((previousDetails) => ({ ...previousDetails, [fieldName]: value }));
          setError(null);
        }}
      />
      <RoleField value={role} isEditable={!account} onChange={setRole} />
      <PermissionFields role={role} permissions={permissions} onChange={setPermissions} />
      {error && <Message type="erreur">{error}</Message>}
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
