"use client";

import { useId, useState } from "react";
import LigneSession from "@/components/securite/LigneSession";
import BoutonTri from "@/components/ui/BoutonTri";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { nomCompte } from "@/lib/comptes";
import { useComptes } from "@/lib/comptes-memoire";
import { inscrireJournal } from "@/lib/journal";
import { deconnecterSession } from "@/lib/sessions-actives";
import { useSessionsActives } from "@/lib/sessions-actives-memoire";
import { normaliser } from "@/lib/texte";

/** Connexions de tout le personnel (administrateur) : qui est connecté, d'où ; déconnexion à distance. 5 par page. */
export default function ConnexionsPersonnel() {
  const rechercheId = useId();
  const comptes = useComptes();
  const [recherche, setRecherche] = useState("");
  const [retour, setRetour] = useState<string | null>(null);
  const confirmation = useConfirmation();
  const compteDe = (compteId: string) => comptes.find((compteDeLaListe) => compteDeLaListe.id === compteId);
  const titulaire = (compteId: string) => {
    const compte = compteDe(compteId);
    return compte ? nomCompte(compte) : "";
  };
  const liste = useListe(
    useSessionsActives().filter((session) => titulaire(session.compteId) && normaliser(`${titulaire(session.compteId)} ${session.lieu} ${session.navigateur}`).includes(normaliser(recherche))),
    { parPage: 5, dateDe: (session) => session.derniereActivite },
  );

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="filtres-journal">
        <div className="filtre">
          <label htmlFor={rechercheId} className="recherche-label">Rechercher</label>
          <input id={rechercheId} type="search" placeholder="Nom, lieu, navigateur…" value={recherche}
            onChange={(evenement) => { setRecherche(evenement.target.value); liste.allerA(1); }} />
        </div>
        <BoutonTri {...liste.tri} />
      </div>
      {liste.visibles.length > 0 ? (
        <ul key={liste.cle} className="demandes liste-paginee">
          {liste.visibles.map((session) => (
            <LigneSession key={session.id} session={session} titulaire={titulaire(session.compteId)}
              actuelle={Boolean(session.actuelle && compteDe(session.compteId)?.estMoi)}>
              <button type="button" className="file-action file-action-danger" onClick={() => confirmation.demander({
                titre: "Déconnecter cette session ?", libelleConfirmer: "Déconnecter",
                texte: `${titulaire(session.compteId)} devra se reconnecter sur cet appareil (${session.appareil}, ${session.lieu}).`,
                caseAConfirmer: `Je confirme la déconnexion de ${titulaire(session.compteId)} sur cet appareil`,
                action: () => {
                  deconnecterSession(session.id);
                  inscrireJournal({ auteur: "Vous", role: "admin", type: "connexion", action: "Session du personnel déconnectée à distance", objet: titulaire(session.compteId) });
                  setRetour(`${titulaire(session.compteId)} est déconnecté(e) de cet appareil.`);
                },
              })}>Déconnecter</button>
            </LigneSession>
          ))}
        </ul>
      ) : (
        <Vide>Aucune connexion.</Vide>
      )}
      <Pagination {...liste.pagination} libelle="connexions" />
      {confirmation.fenetre}
    </>
  );
}
