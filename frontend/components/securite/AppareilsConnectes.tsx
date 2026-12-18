"use client";

import { useState } from "react";
import LigneSession from "@/components/securite/LigneSession";
import BoutonTri from "@/components/ui/BoutonTri";
import Message from "@/components/ui/Message";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { inscrireJournal } from "@/lib/journal";
import { deconnecterAutresSessions, deconnecterSession, type SessionActive } from "@/lib/sessions-actives";
import { useSessionsActives } from "@/lib/sessions-actives-memoire";
import type { Role } from "@/lib/session";

type Props = { compteId: string; auteur: string; role: Role };

/** Appareils connectés au compte : déconnecter un appareil inconnu, ou tous les autres d'un coup. Du plus récent. */
export default function AppareilsConnectes({ compteId, auteur, role }: Props) {
  const sessions = useSessionsActives().filter((session) => session.compteId === compteId);
  const liste = useListe(sessions, { dateDe: (session) => session.derniereActivite });
  const autres = sessions.filter((session) => !session.actuelle).length;
  const [retour, setRetour] = useState<string | null>(null);
  const confirmation = useConfirmation();
  const journal = (action: string) => inscrireJournal({ auteur, role, type: "connexion", action });

  const deconnecter = (session: SessionActive) => confirmation.demander({
    titre: "Déconnecter cet appareil ?", libelleConfirmer: "Déconnecter",
    texte: `${session.appareil} (${session.navigateur}, ${session.lieu}) devra se reconnecter.`,
    caseAConfirmer: "Je confirme la déconnexion de cet appareil",
    action: () => { deconnecterSession(session.id); journal("Appareil déconnecté à distance"); setRetour("L'appareil a été déconnecté."); },
  });

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <p className="hint">Un appareil que vous ne reconnaissez pas ? Déconnectez-le, puis changez votre mot de passe.</p>
      <BoutonTri {...liste.tri} />
      {liste.visibles.length > 0 ? (
        <ul key={liste.cle} className="demandes liste-paginee">
          {liste.visibles.map((session) => (
            <LigneSession key={session.id} session={session} actuelle={Boolean(session.actuelle)}>
              <button type="button" className="file-action file-action-danger" onClick={() => deconnecter(session)}>Déconnecter</button>
            </LigneSession>
          ))}
        </ul>
      ) : (
        <Vide>Aucun appareil connecté.</Vide>
      )}
      {autres > 1 && (
        <div className="booking-actions">
          <button type="button" className="btn btn-outline-danger" onClick={() => confirmation.demander({
            titre: "Déconnecter tous les autres appareils ?", libelleConfirmer: "Tout déconnecter",
            texte: "Seul cet appareil reste connecté. Les autres devront se reconnecter.",
            caseAConfirmer: "Je confirme la déconnexion de tous mes autres appareils",
            action: () => { deconnecterAutresSessions(compteId); journal("Tous les autres appareils déconnectés"); setRetour("Tous vos autres appareils ont été déconnectés."); },
          })}>Déconnecter tous les autres appareils</button>
        </div>
      )}
      {confirmation.fenetre}
    </>
  );
}
