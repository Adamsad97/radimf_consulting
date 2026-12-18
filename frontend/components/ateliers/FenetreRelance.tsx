"use client";

import { useId, useState } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { enAttente, enregistrerSession, inscrits, quandSession, type SessionAtelier } from "@/lib/ateliers";
import { formatDateLongue } from "@/lib/dates";
import { inscrireJournal } from "@/lib/journal";
import { nombre } from "@/lib/texte";

type Destinataires = "inscrits" | "attente" | "tous";
const libellesDestinataires: Record<Destinataires, string> = { inscrits: "Les inscrits", attente: "La liste d'attente", tous: "Les inscrits et la liste d'attente" };
const formatHeure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** « jeudi 10 décembre 2026 · 14 h – 16 h » (en milieu de phrase). */
const quand = (session: SessionAtelier) => quandSession(session).replace(/^./, (premiereLettre) => premiereLettre.toLowerCase());
const texteDeDepart = (session: SessionAtelier, destinataires: Destinataires) => destinataires === "attente"
  ? `Bonjour, vous êtes toujours en liste d'attente pour l'atelier « ${session.titre} » (${quand(session)}). Nous vous écrirons dès qu'une place se libère.`
  : `Bonjour, nous vous rappelons l'atelier « ${session.titre} » : ${quand(session)}, ${session.lieu}. Empêché(e) ? Prévenez-nous pour libérer votre place.`;

type Props = {
  session: SessionAtelier;
  /** Agent animateur (journal) ; sans : l'administrateur. */
  animateur?: string;
  onFermer: () => void;
  onEnvoye: (message: string) => void;
};

/**
 * Relance manuelle par e-mail (secours, en plus des rappels automatiques) : choix des destinataires, message modifiable,
 * date de la dernière relance pour éviter les envois en double.
 */
export default function FenetreRelance({ session, animateur, onFermer, onEnvoye }: Props) {
  const titreId = useId();
  const nomGroupe = useId();
  const texteId = useId();
  const [destinataires, setDestinataires] = useState<Destinataires>("inscrits");
  const [texte, setTexte] = useState(texteDeDepart(session, "inscrits"));
  const [erreur, setErreur] = useState<string | null>(null);
  const listes: Record<Destinataires, typeof session.participants> = { inscrits: inscrits(session), attente: enAttente(session), tous: session.participants };
  const choisis = listes[destinataires];
  const derniere = session.derniereRelance;

  function choisir(nouveauChoix: Destinataires) {
    // Le message suit le choix tant qu'il n'a pas été modifié à la main.
    if (texte === texteDeDepart(session, destinataires)) setTexte(texteDeDepart(session, nouveauChoix));
    setDestinataires(nouveauChoix);
  }

  function envoyer() {
    if (!texte.trim()) return setErreur("Écrivez le message de la relance.");
    const auteur = animateur ?? "Vous";
    // TODO : l'API envoie l'e-mail à chaque destinataire.
    enregistrerSession({ ...session, derniereRelance: { quand: new Date().toISOString(), par: auteur, nombre: choisis.length } });
    inscrireJournal({ auteur, role: animateur ? "agent" : "admin", type: "atelier", action: "Relance manuelle par e-mail",
      objet: `${session.titre} · ${nombre(choisis.length, "destinataire")}` });
    onEnvoye(`Relance envoyée par e-mail à ${nombre(choisis.length, "personne")}.`);
  }

  return (
    <Fenetre ouvert onFermer={onFermer} titreId={titreId}>
      <h2 id={titreId}>Relancer par e-mail</h2>
      {derniere && (
        <p className="champ-aide">
          Dernière relance : le {formatDateLongue.format(new Date(derniere.quand))} à {formatHeure.format(new Date(derniere.quand))},
          par {derniere.par} ({nombre(derniere.nombre, "personne")}).
        </p>
      )}
      <fieldset className="permissions">
        <legend className="recherche-label">Destinataires</legend>
        {(Object.keys(libellesDestinataires) as Destinataires[]).filter((choix) => listes[choix].length > 0).map((choix) => (
          <div key={choix} className="field-check permission">
            <input id={`${nomGroupe}-${choix}`} type="radio" name={nomGroupe} checked={destinataires === choix} onChange={() => choisir(choix)} />
            <label htmlFor={`${nomGroupe}-${choix}`}>{libellesDestinataires[choix]} ({listes[choix].length})</label>
          </div>
        ))}
      </fieldset>
      <Champ id={texteId} label="Message" requis>
        <textarea id={texteId} rows={4} maxLength={500} value={texte} onChange={(evenement) => { setTexte(evenement.target.value); setErreur(null); }} />
      </Champ>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>Annuler</button>
        <button type="button" className="btn" onClick={envoyer}>
          Envoyer à {nombre(choisis.length, "personne")}
        </button>
      </div>
    </Fenetre>
  );
}
