"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import ChampsCoordonnees, { coordonneesVides } from "@/components/formulaires/ChampsCoordonnees";
import ChoixInvitation from "@/components/formulaires/ChoixInvitation";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { aDesErreurs, erreursFormat } from "@/lib/validation";
import { aucuneInvitation, invitationValide, texteInvitation, type Invitation } from "@/lib/invitation";
import { finirPhrase } from "@/lib/texte";

import { lirePreRemplissage, oublierPreRemplissage } from "@/lib/pre-remplissage";
type FicheCreee = {
  prenoms: string;
  nom: string;
  telephone: string;
  email: string;
  /** Invitation à créer un compte : par e-mail, ou aucune. */
  invitation: Invitation;
  /** Agent référent (seulement si `agents` est fourni ; vide : affecté plus tard). */
  agentId?: string;
};

type Props = {
  /** Choix de l'agent référent (facultatif : l'affectation peut se faire plus tard). */
  agents?: { id: string; nom: string }[];
  /** Appelé après la création (sinon, une confirmation s'affiche sur place). */
  onCree?: (fiche: FicheCreee) => void;
};

/** Création d'une fiche bénéficiaire (pré-remplie depuis la recherche). */
export default function NouveauBeneficiaire({ agents, onCree }: Props) {
  const agentChampId = useId();
  // Prénom et nom tapés dans la recherche, puis oubliés.
  const [coordonnees, setCoordonnees] = useState(() => ({ ...coordonneesVides, ...lirePreRemplissage() }));
  useEffect(oublierPreRemplissage, []);
  const [agentId, setAgentId] = useState("");
  const [invitation, setInvitation] = useState<Invitation>(aucuneInvitation);
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreursChamps, setErreursChamps] = useState<ReturnType<typeof erreursFormat>>();
  const [cree, setCree] = useState(false);

  function creer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!coordonnees.nom.trim() || !coordonnees.prenoms.trim() || !coordonnees.telephone.trim()) {
      setErreur("Renseignez le nom, le prénom et le téléphone.");
      return;
    }
    const formats = erreursFormat(coordonnees);
    setErreursChamps(formats);
    if (aDesErreurs(formats)) return setErreur("Corrigez les champs signalés en rouge.");
    // TODO : créer la fiche via l'API (affectation éventuelle à l'agent choisi, invitation par e-mail si demandée).
    const fiche: FicheCreee = {
      prenoms: coordonnees.prenoms.trim(),
      nom: coordonnees.nom.trim(),
      telephone: coordonnees.telephone.trim(),
      email: coordonnees.email.trim(),
      // Pas d'invitation par e-mail sans adresse.
      invitation: invitationValide(invitation, coordonnees),
      agentId: agents ? agentId : undefined,
    };
    if (onCree) onCree(fiche);
    else setCree(true);
  }

  const referent = agents?.find((agent) => agent.id === agentId)?.nom;

  if (cree) {
    return (
      <>
        <Message type="succes">
          {finirPhrase(
            `La fiche de ${coordonnees.prenoms} ${coordonnees.nom} a été créée` +
              (referent === "Vous" ? " : vous en êtes l'agent référent" : referent ? ` et confiée à ${referent}` : ""),
          )}
          {agents && !referent && " Elle est dans « Non affectés » : elle pourra être confiée à un agent plus tard."}
          {texteInvitation(invitationValide(invitation, coordonnees))}
        </Message>
        <p className="note">Démonstration uniquement : aucune fiche n&apos;a été réellement créée.</p>
        <div className="booking-actions">
          <Link href="/espace-pro/agendas/programmer" className="btn">
            Programmer un rendez-vous
          </Link>
          <Link href="/espace-pro/beneficiaires" className="btn btn-outline">
            Retour aux bénéficiaires
          </Link>
        </div>
      </>
    );
  }

  return (
    <form onSubmit={creer} noValidate>
      <ChampsCoordonnees
        erreurs={erreursChamps}
        prefixe="nouveau"
        valeurs={coordonnees}
        facultatifs={["email"]}
        onChange={(champ, valeur) => {
          setCoordonnees((coordonneesPrecedentes) => ({ ...coordonneesPrecedentes, [champ]: valeur }));
          setErreur(null);
        }}
      />
      {agents && (
        <Champ id={agentChampId} label="Agent référent">
          <select id={agentChampId} value={agentId} onChange={(evenement) => { setAgentId(evenement.target.value); setErreur(null); }}>
            <option value="">Ne pas affecter pour l&apos;instant</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.nom}
              </option>
            ))}
          </select>
        </Champ>
      )}
      {agents && !agentId && (
        <p className="hint">
          La personne rejoindra les « Non affectés » : elle pourra être confiée à un agent plus tard.
        </p>
      )}
      <ChoixInvitation valeur={invitation} coordonnees={coordonnees} onChange={setInvitation} />
      {erreur && <Message type="erreur">{erreur}</Message>}
      <button type="submit" className="btn">
        {agents && agentId ? "Créer la fiche et l'affecter" : "Créer la fiche"}
      </button>
    </form>
  );
}
