"use client";

import { useId } from "react";
import { registerAsVisitor, registerMyself } from "@/app/actions/workshops";
import Fenetre from "@/components/ui/Fenetre";
import RegistrationForm from "@/components/workshops/RegistrationForm";
import { formatTimeSlot } from "@/lib/format-date-time";
import { isFull, type WorkshopSession } from "@/lib/workshops";

type Props = {
  /** Session choisie ; nul : fenêtre fermée. */
  session: WorkshopSession | null;
  isSignedIn?: boolean;
  onClose: () => void;
  /** Message de confirmation à afficher sur la page. */
  onRegistered: (message: string) => void;
};

/** Inscription d'un bénéficiaire, avec ou sans compte ; session complète : liste d'attente. */
export default function RegistrationDialog({ session, isSignedIn, onClose, onRegistered }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={session !== null} onFermer={onClose} titreId={titleId}>
      {session && (
        <>
          <h2 id={titleId}>{isFull(session) ? "Rejoindre la liste d'attente" : "S'inscrire"} : {session.title}</h2>
          <p className="workshop-details">{formatTimeSlot(session)} · {session.location}</p>
          {session.description && <p>{session.description}</p>}
          {isFull(session) && <p>La session est complète : vous serez prévenu(e) si une place se libère.</p>}
          <RegistrationForm fieldPrefix="atelier" isSignedIn={isSignedIn} onCancel={onClose}
            submitLabel={isFull(session) ? "Rejoindre la liste d'attente" : "Confirmer l'inscription"}
            onRegister={async (participant) => {
              const result = isSignedIn ? await registerMyself(session.id, participant.specialNeeds) : await registerAsVisitor(session.id, participant);
              if (result.error !== null) return result.error;
              // Une place a pu être prise, ou libérée, depuis l'affichage de la liste.
              onRegistered(result.data.isOnWaitingList
                ? `Vous êtes en liste d'attente pour « ${session.title} ». Vous serez prévenu(e) par e-mail si une place se libère.`
                : `Inscription confirmée à « ${session.title} ». Un e-mail de confirmation est envoyé${isSignedIn ? "" : ` à ${participant.email}`}, puis un rappel la veille.`);
              return null;
            }} />
        </>
      )}
    </Fenetre>
  );
}
