"use client";

import { useState } from "react";
import CarteSession from "@/components/ateliers/CarteSession";
import BoutonTri from "@/components/ui/BoutonTri";
import Message from "@/components/ui/Message";
import { useConfirmation } from "@/components/ui/useConfirmation";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import FenetreInscription from "@/components/ateliers/FenetreInscription";
import { BENEFICIAIRE_CONNECTE, desinscrire, nomParticipant, placesRestantes, positionDe, type SessionAtelier } from "@/lib/ateliers";
import { useSessions } from "@/lib/ateliers-memoire";
import { inscrireJournal } from "@/lib/journal";

const moi = BENEFICIAIRE_CONNECTE;

/** Ateliers à venir dans l'espace bénéficiaire : s'inscrire, rejoindre la liste d'attente, se désinscrire. */
export default function MesAteliers({ aujourdhui }: { aujourdhui: string }) {
  const sessions = useSessions().filter((session) => session.date >= aujourdhui && (!session.annulee || positionDe(session, moi.id) >= 0));
  const liste = useListe(sessions, { parPage: 5, dateDe: (session) => session.date, aVenir: true });
  const [retour, setRetour] = useState<string | null>(null);
  const [aInscrire, setAInscrire] = useState<SessionAtelier | null>(null);
  const confirmation = useConfirmation();
  const journal = (action: string, session: SessionAtelier) => inscrireJournal({ auteur: nomParticipant(moi), role: "beneficiaire", type: "atelier", action, objet: session.titre });

  function seDesinscrire(session: SessionAtelier) {
    desinscrire(session, moi.id);
    journal("Désinscription d'un atelier", session);
    setRetour(`Vous n'êtes plus inscrit(e) à « ${session.titre} ».`);
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <BoutonTri {...liste.tri} />
      {liste.visibles.length > 0 ? (
        <ul key={liste.cle} className="ateliers liste-paginee">
          {liste.visibles.map((session) => {
            const position = positionDe(session, moi.id);
            return (
              <CarteSession key={session.id} session={session}>
                {session.annulee ? (
                  <span className="pill pill-neutre">Annulée</span>
                ) : position < 0 ? (
                  <button type="button" className="btn" onClick={() => setAInscrire(session)}>
                    {placesRestantes(session) > 0 ? "M'inscrire" : "Rejoindre la liste d'attente"}
                  </button>
                ) : (
                  <>
                    <span className={position < session.places ? "pill" : "pill pill-a-faire"}>
                      {position < session.places ? "Inscrit(e)" : `Liste d'attente : ${position - session.places + 1}ᵉ`}
                    </span>
                    <button type="button" className="file-action file-action-danger" onClick={() => confirmation.demander(position < session.places
                      ? { titre: "Vous désinscrire ?", libelleConfirmer: "Me désinscrire", texte: `Votre place à « ${session.titre} » sera donnée à la première personne en liste d'attente.`,
                        caseAConfirmer: "Je confirme ma désinscription de cet atelier", action: () => seDesinscrire(session) }
                      : { titre: "Quitter la liste d'attente ?", libelleConfirmer: "Quitter la liste", texte: `Vous ne serez plus prévenu(e) si une place se libère à « ${session.titre} ».`,
                        caseAConfirmer: "Je confirme quitter la liste d'attente", action: () => seDesinscrire(session) })}>
                      {position < session.places ? "Me désinscrire" : "Quitter la liste"}
                    </button>
                  </>
                )}
              </CarteSession>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucun atelier programmé pour le moment.</Vide>
      )}
      <Pagination {...liste.pagination} libelle="ateliers" />
      {confirmation.fenetre}
      <FenetreInscription session={aInscrire} compte={moi} onFermer={() => setAInscrire(null)}
        onInscrit={(message) => { setRetour(message); setAInscrire(null); }} />
    </>
  );
}
