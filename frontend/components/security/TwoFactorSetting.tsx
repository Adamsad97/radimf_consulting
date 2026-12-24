"use client";

import { useState } from "react";
import { setTwoFactorEnabled } from "@/app/actions/security";
import { useActionFeedback } from "@/components/security/useActionFeedback";
import Avertissement from "@/components/ui/Avertissement";
import Interrupteur from "@/components/ui/Interrupteur";
import { useConfirmation } from "@/components/ui/useConfirmation";

type Props = { isEnabled: boolean; isStaff: boolean };

/** Double authentification par code envoyé par e-mail à chaque connexion : chacun l'active ou la désactive pour son compte. */
export default function TwoFactorSetting({ isEnabled, isStaff }: Props) {
  // L'avertissement réapparaît à chaque visite et après chaque désactivation, tant que la protection est désactivée.
  const [isWarningClosed, setIsWarningClosed] = useState(false);
  const confirmation = useConfirmation();
  const feedback = useActionFeedback();

  async function change(shouldEnable: boolean) {
    const isSaved = await feedback.run(() => setTwoFactorEnabled(shouldEnable),
      shouldEnable ? "Double authentification activée : un code vous sera demandé à la prochaine connexion." : "Double authentification désactivée.");
    if (isSaved) setIsWarningClosed(false);
  }

  return (
    <>
      {feedback.message}
      {/* Activer : immédiat. Désactiver : confirmation (le compte devient moins protégé). L'avertissement s'ancre sous l'interrupteur. */}
      <div className="setting-with-warning">
        <Interrupteur libelle="Code par e-mail à chaque connexion" actif={isEnabled} etats={{ actif: "Activée", inactif: "Désactivée" }}
          onChange={(shouldEnable) => (shouldEnable ? change(true) : confirmation.demander({
            titre: "Désactiver la double authentification ?", libelleConfirmer: "Désactiver",
            texte: isStaff
              ? "Déconseillé : votre mot de passe suffira pour ouvrir votre espace et les dossiers des bénéficiaires. Si quelqu'un le découvre, rien ne l'arrêtera."
              : "Votre mot de passe suffira de nouveau pour entrer dans votre espace : votre compte sera moins protégé.",
            caseAConfirmer: "Je confirme la désactivation de la double authentification", action: () => change(false),
          }))} />
        {!isEnabled && !isWarningClosed && (
          <Avertissement titre="Double authentification désactivée" onFermer={() => setIsWarningClosed(true)}>
            {isStaff
              ? "Votre compte n'est protégé que par votre mot de passe. S'il est découvert, quelqu'un pourrait ouvrir les dossiers des bénéficiaires. Réactivez-la dès que possible."
              : "Votre compte n'est protégé que par votre mot de passe. Activez-la pour mieux protéger vos démarches et vos documents."}
          </Avertissement>
        )}
      </div>
      <p className="hint">
        {isStaff
          ? "Fortement recommandée pour le personnel : votre compte ouvre les dossiers des bénéficiaires. Après le mot de passe, un code à 6 chiffres est envoyé à votre adresse e-mail professionnelle."
          : "Recommandée : même si quelqu'un connaît votre mot de passe, il ne peut pas entrer sans le code envoyé à votre adresse e-mail."}
      </p>
      {confirmation.fenetre}
    </>
  );
}
