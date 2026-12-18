"use client";

import { useId, useState } from "react";
import FenetreRelance from "@/components/ateliers/FenetreRelance";
import FormInscription from "@/components/ateliers/FormInscription";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";
import DonneeMasquee from "@/components/ui/DonneeMasquee";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import {
  dejaSurLaListe, desinscrire, enAttente, inscrire, inscrits, nomParticipant, noterPresence, positionDe, quandSession, type Participant, type Presence, type SessionAtelier,
} from "@/lib/ateliers";
import { emailMasque } from "@/lib/comptes";
import { inscrireJournal } from "@/lib/journal";
import { nombre, telephoneMasque } from "@/lib/texte";

const libellesPresence: Record<Presence, string> = { present: "Présent", absent: "Absent" };
let compteur = 0;

type Props = {
  session: SessionAtelier | null;
  aujourdhui: string;
  /** Agent animateur (son nom, pour le journal) ; sans : l'administrateur. */
  animateur?: string;
  onFermer: () => void;
};

/**
 * Participants d'une session : inscrits et liste d'attente avec leurs coordonnées (masquées par défaut) et besoins,
 * inscription par l'agence (téléphone, accueil) et désinscription avant la session ; pointage des présences le jour même et après.
 */
export default function FenetreParticipants({ session, ...autres }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={session !== null} onFermer={autres.onFermer} titreId={titreId} className="modal modal-large">
      {session && <Participants key={session.id} session={session} titreId={titreId} {...autres} />}
    </Fenetre>
  );
}

function Participants({ session, aujourdhui, animateur, onFermer, titreId }: Omit<Props, "session"> & { session: SessionAtelier; titreId: string }) {
  const [ajout, setAjout] = useState(false);
  const [retour, setRetour] = useState<string | null>(null);
  const [aDesinscrire, setADesinscrire] = useState<Participant | null>(null);
  const [relance, setRelance] = useState(false);
  const pointage = session.date <= aujourdhui;
  const modifiable = !pointage && !session.annulee;
  const presents = inscrits(session).filter((participant) => participant.presence === "present").length;
  const absents = inscrits(session).filter((participant) => participant.presence === "absent").length;
  const journal = (action: string, objet: string) => inscrireJournal({ auteur: animateur ?? "Vous", role: animateur ? "agent" : "admin", type: "atelier", action, objet: `${objet} · ${session.titre}` });

  function retirer(participant: Participant) {
    const promu = desinscrire(session, participant.id);
    journal("Désinscription d'un atelier", nomParticipant(participant));
    setRetour(`${nomParticipant(participant)} est désinscrit(e).${promu ? ` ${promu} obtient la place libérée et sera prévenu(e).` : ""}`);
  }

  const ligne = (participant: Participant, rang: number) => (
    <li key={participant.id} className="participant">
      <span className="participant-rang">{rang}</span>
      <span className="participant-nom">
        {nomParticipant(participant)}
        {participant.parAgence && <span className="participant-origine">inscrit(e) par l&apos;agence</span>}
        <span className="participant-contact">
          <span className="participant-donnee"><DonneeMasquee valeur={participant.email} masque={emailMasque(participant.email)}
            description={`l'e-mail de ${nomParticipant(participant)}`} onAfficher={() => journal("E-mail d'un participant affiché", nomParticipant(participant))} /></span>
          {participant.telephone && (
            <span className="participant-donnee"><DonneeMasquee valeur={participant.telephone} masque={telephoneMasque(participant.telephone)}
              description={`le téléphone de ${nomParticipant(participant)}`} onAfficher={() => journal("Téléphone d'un participant affiché", nomParticipant(participant))} /></span>
          )}
        </span>
        {participant.besoin && <span className="participant-besoin">Besoin : {participant.besoin}</span>}
      </span>
      {pointage && rang <= session.places ? (
        <span className="participant-presence" role="group" aria-label={`Présence de ${nomParticipant(participant)}`}>
          {(Object.keys(libellesPresence) as Presence[]).map((presence) => (
            <button key={presence} type="button" aria-pressed={participant.presence === presence}
              className={`presence presence-${presence}`} onClick={() => noterPresence(session, participant.id, presence)}>
              {libellesPresence[presence]}
            </button>
          ))}
        </span>
      ) : modifiable && (
        <button type="button" className="file-action file-action-danger" onClick={() => setADesinscrire(participant)}>Désinscrire</button>
      )}
    </li>
  );

  return (
    <>
      <h2 id={titreId}>{pointage ? "Présences" : "Participants"} · {session.titre}</h2>
      {retour && <Message type="succes">{retour}</Message>}

      <h3 className="participants-titre">
        Inscrits ({inscrits(session).length}/{session.places})
        {pointage && <span className="participants-bilan">{nombre(presents, "présent")} · {nombre(absents, "absent")} · {inscrits(session).length - presents - absents} à pointer</span>}
      </h3>
      {inscrits(session).length > 0
        ? <ol className="participants">{inscrits(session).map((participant, index) => ligne(participant, index + 1))}</ol>
        : <Vide>Personne n&apos;est encore inscrit.</Vide>}

      {enAttente(session).length > 0 && (
        <>
          <h3 className="participants-titre">Liste d&apos;attente ({enAttente(session).length})</h3>
          <ol className="participants">{enAttente(session).map((participant, index) => ligne(participant, session.places + index + 1))}</ol>
        </>
      )}

      {modifiable && ajout ? (
        <section className="participants-ajout" aria-label="Inscrire une personne">
          <h3 className="participants-titre">Inscrire une personne (téléphone, accueil)</h3>
          <FormInscription prefixe="agence" libelleEnvoyer="Inscrire" onAnnuler={() => setAjout(false)}
            onInscrire={(inscription) => {
              if (dejaSurLaListe(session, inscription)) return `${nomParticipant(inscription)} est déjà sur la liste.`;
              const resultat = inscrire(session, { id: `p-agence-${++compteur}`, parAgence: true, ...inscription });
              journal(resultat === "inscrit" ? "Inscription à un atelier" : "Ajout en liste d'attente", nomParticipant(inscription));
              setRetour(resultat === "inscrit" ? `${nomParticipant(inscription)} est inscrit(e).` : `Session complète : ${nomParticipant(inscription)} est en liste d'attente.`);
              setAjout(false);
              return null;
            }} />
        </section>
      ) : (
        <div className="booking-actions">
          {modifiable && <button type="button" className="btn" onClick={() => { setAjout(true); setRetour(null); }}>+ Inscrire une personne</button>}
          {modifiable && session.participants.length > 0 && (
            <button type="button" className="btn btn-outline" onClick={() => { setRelance(true); setRetour(null); }}>Relancer par e-mail</button>
          )}
          <button type="button" className="btn btn-outline" onClick={onFermer}>Fermer</button>
        </div>
      )}

      {relance && (
        <FenetreRelance session={session} animateur={animateur} onFermer={() => setRelance(false)}
          onEnvoye={(message) => { setRetour(message); setRelance(false); }} />
      )}
      <FenetreConfirmation ouvert={aDesinscrire !== null} titre="Désinscrire cette personne ?" libelleConfirmer="Désinscrire" danger
        caseAConfirmer={aDesinscrire ? `Je confirme la désinscription de ${nomParticipant(aDesinscrire)}` : ""}
        onFermer={() => setADesinscrire(null)}
        onConfirmer={() => { if (aDesinscrire) retirer(aDesinscrire); setADesinscrire(null); }}>
        {aDesinscrire && (
          <p>
            <strong>{nomParticipant(aDesinscrire)}</strong> sera retiré(e) {positionDe(session, aDesinscrire.id) < session.places ? "des inscrits" : "de la liste d'attente"} de
            « {session.titre} » ({quandSession(session)}) et prévenu(e) par e-mail.
            {positionDe(session, aDesinscrire.id) < session.places && enAttente(session)[0] && ` ${nomParticipant(enAttente(session)[0])}, premier(e) de la liste d'attente, obtiendra la place.`}
          </p>
        )}
      </FenetreConfirmation>
    </>
  );
}
