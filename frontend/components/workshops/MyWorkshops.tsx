"use client";

import { useState } from "react";
import { unregisterMyself } from "@/app/actions/workshops";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import RegistrationDialog from "@/components/workshops/RegistrationDialog";
import SessionCard from "@/components/workshops/SessionCard";
import { isFull, SESSIONS_PER_PAGE, type MyWorkshopSession } from "@/lib/workshops";

/** Ateliers à venir dans l'espace bénéficiaire : s'inscrire, rejoindre la liste d'attente, se désinscrire. */
export default function MyWorkshops({ sessions }: { sessions: MyWorkshopSession[] }) {
  const list = useListe(sessions, { parPage: SESSIONS_PER_PAGE, dateDe: ({ day }) => day, aVenir: true });
  const [chosenSession, setChosenSession] = useState<MyWorkshopSession | null>(null);
  const feedback = useActionFeedback();
  const confirmation = useConfirmation();

  function askToUnregister({ id, title, registration }: MyWorkshopSession) {
    const action = () => void feedback.run(() => unregisterMyself(id), `Vous n'êtes plus inscrit(e) à « ${title} ».`);
    confirmation.demander(registration?.waitingRank
      ? { titre: "Quitter la liste d'attente ?", libelleConfirmer: "Quitter la liste", texte: `Vous ne serez plus prévenu(e) si une place se libère à « ${title} ».`,
        caseAConfirmer: "Je confirme quitter la liste d'attente", action }
      : { titre: "Vous désinscrire ?", libelleConfirmer: "Me désinscrire", texte: `Votre place à « ${title} » sera donnée à la première personne en liste d'attente.`,
        caseAConfirmer: "Je confirme ma désinscription de cet atelier", action });
  }

  return (
    <>
      {feedback.message}
      <BoutonTri {...list.tri} />
      {list.visibles.length > 0 ? (
        <ul key={list.cle} className="workshops liste-paginee">
          {list.visibles.map((session) => {
            const { registration, isCancelled, isOpen } = session;
            return (
              <SessionCard key={session.id} session={session}>
                {isCancelled && <span className="pill pill-neutre">Annulée</span>}
                {!isCancelled && registration && (
                  <span className={registration.waitingRank ? "pill pill-a-faire" : "pill"}>
                    {registration.waitingRank ? `Liste d'attente : ${registration.waitingRank}${registration.waitingRank === 1 ? "ʳᵉ" : "ᵉ"}` : "Inscrit(e)"}
                  </span>
                )}
                {!isCancelled && !registration && !isOpen && <span className="pill pill-neutre">Inscriptions closes</span>}
                {isOpen && (registration ? (
                  <button type="button" className="file-action file-action-danger" disabled={feedback.isRunning} onClick={() => askToUnregister(session)}>
                    {registration.waitingRank ? "Quitter la liste" : "Me désinscrire"}
                  </button>
                ) : (
                  <button type="button" className="btn" onClick={() => setChosenSession(session)}>
                    {isFull(session) ? "Rejoindre la liste d'attente" : "M'inscrire"}
                  </button>
                ))}
              </SessionCard>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucun atelier programmé pour le moment.</Vide>
      )}
      <Pagination {...list.pagination} libelle="ateliers" />
      {confirmation.fenetre}
      <RegistrationDialog session={chosenSession} isSignedIn onClose={() => setChosenSession(null)}
        onRegistered={(message) => { feedback.showSuccess(message); setChosenSession(null); }} />
    </>
  );
}
