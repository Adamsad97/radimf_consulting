"use client";

import { useState } from "react";
import { changerDoubleAuthentification } from "@/app/actions/auth";
import Avertissement from "@/components/ui/Avertissement";
import Interrupteur from "@/components/ui/Interrupteur";
import Message from "@/components/ui/Message";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { inscrireJournal } from "@/lib/journal";
import type { Role } from "@/lib/session";

type Props = { compteId: string; role: Role; activeAuDepart: boolean; /** Nom affiché dans le journal. */ auteur: string };

/** Double authentification par code envoyé par e-mail à chaque connexion : chacun l'active ou la désactive pour son compte. */
export default function DoubleAuthentification({ compteId, role, activeAuDepart, auteur }: Props) {
  const [active, setActive] = useState(activeAuDepart);
  const [retour, setRetour] = useState<string | null>(null);
  // L'avertissement réapparaît à chaque visite et après chaque désactivation, tant que la protection est désactivée.
  const [avertissementFerme, setAvertissementFerme] = useState(false);
  const confirmation = useConfirmation();
  const personnel = role !== "beneficiaire";

  async function changer(nouvelEtat: boolean) {
    await changerDoubleAuthentification(compteId, nouvelEtat);
    inscrireJournal({ auteur, role, type: "connexion", action: nouvelEtat ? "Double authentification activée" : "Double authentification désactivée" });
    setActive(nouvelEtat);
    setAvertissementFerme(false);
    setRetour(nouvelEtat ? "Double authentification activée : un code vous sera demandé à la prochaine connexion." : "Double authentification désactivée.");
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      {/* Activer : immédiat. Désactiver : confirmation (le compte devient moins protégé). L'avertissement s'ancre sous l'interrupteur. */}
      <div className="reglage-avec-avertissement">
        <Interrupteur libelle="Code par e-mail à chaque connexion" actif={active} etats={{ actif: "Activée", inactif: "Désactivée" }}
          onChange={(demande) => (demande ? changer(true) : confirmation.demander({
            titre: "Désactiver la double authentification ?", libelleConfirmer: "Désactiver",
            texte: personnel
              ? "Déconseillé : votre mot de passe suffira pour ouvrir votre espace et les dossiers des bénéficiaires. Si quelqu'un le découvre, rien ne l'arrêtera."
              : "Votre mot de passe suffira de nouveau pour entrer dans votre espace : votre compte sera moins protégé.",
            caseAConfirmer: "Je confirme la désactivation de la double authentification", action: () => changer(false),
          }))} />
        {!active && !avertissementFerme && (
          <Avertissement titre="Double authentification désactivée" onFermer={() => setAvertissementFerme(true)}>
            {personnel
              ? "Votre compte n'est protégé que par votre mot de passe. S'il est découvert, quelqu'un pourrait ouvrir les dossiers des bénéficiaires. Réactivez-la dès que possible."
              : "Votre compte n'est protégé que par votre mot de passe. Activez-la pour mieux protéger vos démarches et vos documents."}
          </Avertissement>
        )}
      </div>
      <p className="hint">
        {personnel
          ? "Fortement recommandée pour le personnel : votre compte ouvre les dossiers des bénéficiaires. Après le mot de passe, un code à 6 chiffres est envoyé à votre adresse e-mail professionnelle."
          : "Recommandée : même si quelqu'un connaît votre mot de passe, il ne peut pas entrer sans le code envoyé à votre adresse e-mail."}
      </p>
      {confirmation.fenetre}
    </>
  );
}
