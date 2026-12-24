"use client";

import { useId, useState } from "react";
import { closeStaffSession } from "@/app/actions/security";
import SessionRow from "@/components/security/SessionRow";
import { useActionFeedback } from "@/components/security/useActionFeedback";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { getBrowserLabel, getDeviceLabel, type StaffSession } from "@/lib/open-sessions";
import { normaliser } from "@/lib/texte";

/** Connexions de tout le personnel (administrateur) : qui est connecté, sur quel appareil ; déconnexion à distance. 5 par page. */
export default function StaffSessions({ sessions }: { sessions: StaffSession[] }) {
  const searchId = useId();
  const [search, setSearch] = useState("");
  const confirmation = useConfirmation();
  const feedback = useActionFeedback();
  const list = useListe(
    sessions.filter((session) => normaliser(`${session.accountName} ${getDeviceLabel(session)} ${getBrowserLabel(session)}`).includes(normaliser(search))),
    { parPage: 5, dateDe: (session) => session.lastActiveAt },
  );

  const confirmClosing = (session: StaffSession) => confirmation.demander({
    titre: "Déconnecter cette session ?", libelleConfirmer: "Déconnecter",
    texte: `${session.accountName} devra se reconnecter sur cet appareil (${getDeviceLabel(session)}, ${getBrowserLabel(session)}).`,
    caseAConfirmer: `Je confirme la déconnexion de ${session.accountName} sur cet appareil`,
    action: () => feedback.run(() => closeStaffSession(session.id), `${session.accountName} est déconnecté(e) de cet appareil.`),
  });

  return (
    <>
      {feedback.message}
      <div className="filtres-journal">
        <div className="filtre">
          <label htmlFor={searchId} className="recherche-label">Rechercher</label>
          <input id={searchId} type="search" placeholder="Nom, appareil, navigateur…" value={search}
            onChange={(event) => { setSearch(event.target.value); list.allerA(1); }} />
        </div>
        <BoutonTri {...list.tri} />
      </div>
      {list.visibles.length > 0 ? (
        <ul key={list.cle} className="demandes liste-paginee">
          {list.visibles.map((session) => (
            <SessionRow key={session.id} session={session} accountName={session.accountName}>
              <button type="button" className="file-action file-action-danger" onClick={() => confirmClosing(session)}>Déconnecter</button>
            </SessionRow>
          ))}
        </ul>
      ) : (
        <Vide>Aucune connexion.</Vide>
      )}
      <Pagination {...list.pagination} libelle="connexions" />
      {confirmation.fenetre}
    </>
  );
}
