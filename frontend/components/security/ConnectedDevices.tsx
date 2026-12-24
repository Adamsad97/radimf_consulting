"use client";

import { closeOtherSessions, closeOwnSession } from "@/app/actions/security";
import SessionRow from "@/components/security/SessionRow";
import { useActionFeedback } from "@/components/security/useActionFeedback";
import BoutonTri from "@/components/ui/BoutonTri";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { getBrowserLabel, getDeviceLabel, type OpenSession } from "@/lib/open-sessions";

/** Appareils connectés au compte : déconnecter un appareil inconnu, ou tous les autres d'un coup. Du plus récent. */
export default function ConnectedDevices({ sessions }: { sessions: OpenSession[] }) {
  const list = useListe(sessions, { dateDe: (session) => session.lastActiveAt });
  const confirmation = useConfirmation();
  const feedback = useActionFeedback();

  const confirmClosing = (session: OpenSession) => confirmation.demander({
    titre: "Déconnecter cet appareil ?", libelleConfirmer: "Déconnecter",
    texte: `${getDeviceLabel(session)} (${getBrowserLabel(session)}) devra se reconnecter.`,
    caseAConfirmer: "Je confirme la déconnexion de cet appareil",
    action: () => feedback.run(() => closeOwnSession(session.id), "L'appareil a été déconnecté."),
  });

  return (
    <>
      {feedback.message}
      <p className="hint">Un appareil que vous ne reconnaissez pas ? Déconnectez-le, puis changez votre mot de passe.</p>
      <BoutonTri {...list.tri} />
      {list.visibles.length > 0 ? (
        <ul key={list.cle} className="demandes liste-paginee">
          {list.visibles.map((session) => (
            <SessionRow key={session.id} session={session}>
              <button type="button" className="file-action file-action-danger" onClick={() => confirmClosing(session)}>Déconnecter</button>
            </SessionRow>
          ))}
        </ul>
      ) : (
        <Vide>Aucun appareil connecté.</Vide>
      )}
      {sessions.filter((session) => !session.isCurrent).length > 1 && (
        <div className="booking-actions">
          <button type="button" className="btn btn-outline-danger" onClick={() => confirmation.demander({
            titre: "Déconnecter tous les autres appareils ?", libelleConfirmer: "Tout déconnecter",
            texte: "Seul cet appareil reste connecté. Les autres devront se reconnecter.",
            caseAConfirmer: "Je confirme la déconnexion de tous mes autres appareils",
            action: () => feedback.run(closeOtherSessions, "Tous vos autres appareils ont été déconnectés."),
          })}>Déconnecter tous les autres appareils</button>
        </div>
      )}
      {confirmation.fenetre}
    </>
  );
}
