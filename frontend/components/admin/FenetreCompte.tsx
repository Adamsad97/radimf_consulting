"use client";

import { useId, useState, type FormEvent } from "react";
import ChoixPermissions from "@/components/admin/ChoixPermissions";
import ChoixRole from "@/components/admin/ChoixRole";
import ChampsCoordonnees from "@/components/formulaires/ChampsCoordonnees";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { aDesErreurs, erreursFormat } from "@/lib/validation";
import { identifiantMasque, permissionsParDefaut, permissionsValides, type Compte, type Role } from "@/lib/comptes";

type Valeurs = Pick<Compte, "prenom" | "nom" | "email" | "telephone" | "role" | "permissions">;

type Props = {
  /** null : fenêtre fermée ; « nouveau » : création ; sinon : compte à modifier. */
  compte: Compte | "nouveau" | null;
  onFermer: () => void;
  onEnregistrer: (valeurs: Valeurs) => void;
};

/** Création ou modification d'un compte : coordonnées, rôle unique, permissions du rôle. */
export default function FenetreCompte({ compte, onFermer, onEnregistrer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={compte !== null} onFermer={onFermer} titreId={titreId} className="modal modal-large">
      {compte && (
        <Formulaire key={compte === "nouveau" ? "nouveau" : compte.id} titreId={titreId}
          compte={compte === "nouveau" ? null : compte} onFermer={onFermer} onEnregistrer={onEnregistrer} />
      )}
    </Fenetre>
  );
}

function Formulaire({
  titreId,
  compte,
  onFermer,
  onEnregistrer,
}: Omit<Props, "compte"> & { titreId: string; compte: Compte | null }) {
  const [coordonnees, setCoordonnees] = useState({
    prenoms: compte?.prenom ?? "",
    nom: compte?.nom ?? "",
    email: compte?.email ?? "",
    telephone: compte?.telephone ?? "",
  });
  const [role, setRole] = useState<Role>(compte?.role ?? "agent");
  const [droits, setDroits] = useState(compte?.permissions ?? permissionsParDefaut.agent);
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreursChamps, setErreursChamps] = useState<ReturnType<typeof erreursFormat>>();

  function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!coordonnees.prenoms.trim() || !coordonnees.nom.trim() || !coordonnees.email.trim()) {
      setErreur("Le prénom, le nom et l'adresse e-mail sont obligatoires.");
      return;
    }
    const formats = erreursFormat(coordonnees);
    setErreursChamps(formats);
    if (aDesErreurs(formats)) return setErreur("Corrigez les champs signalés en rouge.");
    onEnregistrer({
      prenom: coordonnees.prenoms.trim(),
      nom: coordonnees.nom.trim(),
      email: coordonnees.email.trim(),
      telephone: coordonnees.telephone.trim(),
      role,
      // Administrateur : toutes ses permissions. Agent : uniquement des permissions d'agent.
      permissions: permissionsValides(role, droits),
    });
  }

  return (
    <form onSubmit={enregistrer} noValidate>
      <h2 id={titreId}>{compte ? "Modifier le compte" : "Créer un compte"}</h2>
      {compte ? (
        <p className="hint">Identifiant de connexion : <strong>{identifiantMasque(compte.identifiant)}</strong> (il ne change jamais ; « Afficher » dans la liste des comptes).</p>
      ) : (
        <p className="hint">
          Un identifiant de connexion unique est généré à la création : 8 chiffres et la première lettre du nom
          (ex. : 12345678D). La personne le reçoit avec
          l&apos;invitation, à son adresse e-mail de contact, pour choisir son mot de passe.
        </p>
      )}
      <ChampsCoordonnees
        erreurs={erreursChamps}
        prefixe="compte"
        valeurs={coordonnees}
        facultatifs={["telephone"]}
        exemples={{ nom: "Nom", prenoms: "Prénom", email: "adresse e-mail de contact" }}
        onChange={(champ, valeur) => {
          setCoordonnees((coordonneesPrecedentes) => ({ ...coordonneesPrecedentes, [champ]: valeur }));
          setErreur(null);
        }}
      />
      <ChoixRole
        valeur={role}
        modifiable={!compte}
        onChange={(nouveau) => {
          setRole(nouveau);
          // Changer de rôle repart des permissions par défaut du nouveau rôle : aucun cumul.
          setDroits(permissionsParDefaut[nouveau]);
        }}
      />
      <ChoixPermissions role={role} valeurs={droits} onChange={setDroits} />
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="submit" className="btn">
          {compte ? "Enregistrer" : "Créer le compte"}
        </button>
      </div>
    </form>
  );
}
