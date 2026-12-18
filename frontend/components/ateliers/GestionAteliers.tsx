"use client";

import { useState } from "react";
import FenetreParticipants from "@/components/ateliers/FenetreParticipants";
import FenetreSession from "@/components/admin/FenetreSession";
import CarteSession from "@/components/ateliers/CarteSession";
import BoutonTri from "@/components/ui/BoutonTri";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { enregistrerSession, etatSession, inscrits, libellesEtatSession, nouvelIdAtelier, type EtatSession, type SessionAtelier } from "@/lib/ateliers";
import { useSessions } from "@/lib/ateliers-memoire";
import { inscrireJournal } from "@/lib/journal";
import { nombre } from "@/lib/texte";

type Onglet = "a-venir" | "passees";
const libellesOnglet: Record<Onglet, string> = { "a-venir": "À venir", passees: "Terminées et annulées" };
const classesEtat: Record<EtatSession, string> = { ouverte: "pill", complete: "pill pill-a-faire", passee: "pill pill-neutre", annulee: "pill pill-neutre" };

/**
 * Sessions d'atelier : programmer, modifier, annuler ; inscriptions, liste d'attente et présences. 5 par page.
 * Avec `animateur` (espace agent) : seulement ses sessions, participants et présences, sans programmer, modifier ni annuler.
 */
export default function GestionAteliers({ aujourdhui, animateur }: { aujourdhui: string; animateur?: string }) {
  const sessions = useSessions().filter((session) => !animateur || session.animateur === animateur);
  const [onglet, setOnglet] = useState<Onglet>("a-venir");
  const ongletDe = (session: SessionAtelier): Onglet => (session.annulee || session.date < aujourdhui ? "passees" : "a-venir");
  const liste = useListe(sessions.filter((session) => ongletDe(session) === onglet), { parPage: 5, dateDe: (session) => session.date, aVenir: onglet === "a-venir" });
  const [edition, setEdition] = useState<SessionAtelier | "nouvelle" | null>(null);
  const [participantsDe, setParticipantsDe] = useState<string | null>(null);
  const [aAnnuler, setAAnnuler] = useState<SessionAtelier | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  const journal = (action: string, objet: string) => inscrireJournal({ auteur: "Vous", role: "admin", type: "atelier", action, objet });

  function enregistrer(valeurs: Omit<SessionAtelier, "id" | "participants">) {
    const existante = edition === "nouvelle" ? null : edition;
    enregistrerSession({ id: existante?.id ?? nouvelIdAtelier(), participants: existante?.participants ?? [], ...valeurs });
    journal(existante ? "Session d'atelier modifiée" : "Session d'atelier programmée", valeurs.titre);
    setRetour(existante ? "La session a été modifiée. Les inscrits seront prévenus." : "La session est programmée : les inscriptions sont ouvertes.");
    setEdition(null);
    if (!existante) {
      const ongletVoulu = valeurs.date >= aujourdhui ? "a-venir" : "passees";
      setOnglet(ongletVoulu);
      liste.reinitialiser(ongletVoulu === "a-venir" ? "ancien" : "recent");
    }
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      {!animateur && (
        <div className="booking-actions">
          <button type="button" className="btn" onClick={() => setEdition("nouvelle")}>+ Programmer une session</button>
        </div>
      )}

      <div className="onglets" role="tablist" aria-label="Sessions">
        {(Object.keys(libellesOnglet) as Onglet[]).map((ongletPossible) => (
          <button key={ongletPossible} type="button" role="tab" aria-selected={onglet === ongletPossible}
            className={onglet === ongletPossible ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"}
            onClick={() => { setOnglet(ongletPossible); liste.reinitialiser(ongletPossible === "a-venir" ? "ancien" : "recent"); }}>
            {libellesOnglet[ongletPossible]} ({sessions.filter((session) => ongletDe(session) === ongletPossible).length})
          </button>
        ))}
      </div>
      <BoutonTri {...liste.tri} />

      {liste.visibles.length > 0 ? (
        <ul key={`${onglet}-${liste.cle}`} className="ateliers liste-paginee">
          {liste.visibles.map((session) => {
            const etat = etatSession(session, aujourdhui);
            const aVenir = etat === "ouverte" || etat === "complete";
            return (
              <CarteSession key={session.id} session={session}>
                <span className={classesEtat[etat]}>{libellesEtatSession[etat]}</span>
                {!session.annulee && (
                  <button type="button" className="file-action" onClick={() => setParticipantsDe(session.id)}>
                    {aVenir ? "Participants" : "Présences"} ({inscrits(session).length})
                  </button>
                )}
                {aVenir && !animateur && <button type="button" className="file-action" onClick={() => setEdition(session)}>Modifier</button>}
                {aVenir && !animateur && <button type="button" className="file-action file-action-danger" onClick={() => setAAnnuler(session)}>Annuler</button>}
              </CarteSession>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucune session.</Vide>
      )}
      <Pagination {...liste.pagination} libelle="sessions" />

      <FenetreSession session={edition} aujourdhui={aujourdhui} onFermer={() => setEdition(null)} onEnregistrer={enregistrer} />
      <FenetreParticipants session={sessions.find((session) => session.id === participantsDe) ?? null}
        aujourdhui={aujourdhui} animateur={animateur} onFermer={() => setParticipantsDe(null)} />
      <FenetreConfirmation ouvert={aAnnuler !== null} titre="Annuler cette session ?" libelleConfirmer="Annuler la session" danger
        caseAConfirmer={aAnnuler ? `Je confirme l'annulation de la session « ${aAnnuler.titre} »` : ""}
        onFermer={() => setAAnnuler(null)}
        onConfirmer={() => {
          if (aAnnuler) {
            enregistrerSession({ ...aAnnuler, annulee: true });
            journal("Session d'atelier annulée", aAnnuler.titre);
            setRetour(`La session « ${aAnnuler.titre} » est annulée.`);
          }
          setAAnnuler(null);
        }}>
        {/* TODO : l'API prévient chaque personne inscrite ou en attente. */}
        <p>{aAnnuler && aAnnuler.participants.length > 0 ? `${nombre(aAnnuler.participants.length, "personne inscrite ou en attente sera prévenue", "personnes inscrites ou en attente seront prévenues")}.` : "Personne n'est encore inscrit."}</p>
      </FenetreConfirmation>
    </>
  );
}
