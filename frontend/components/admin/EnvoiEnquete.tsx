"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { inscrits, nomParticipant, quandSession } from "@/lib/ateliers";
import { useSessions } from "@/lib/ateliers-memoire";
import { beneficiairesConnus } from "@/lib/affectations-memoire";
import { nomComplet } from "@/lib/beneficiaires";
import { emailMasque } from "@/lib/comptes";
import { maintenantIso, versDateIso } from "@/lib/dates";
import { ajouterEnvois } from "@/lib/envois";
import { inscrireJournal } from "@/lib/journal";
import { apercu } from "@/lib/modeles-messages";
import { useModelesMessages } from "@/lib/modeles-messages-memoire";
import { ajouterQuestionnaires, type Questionnaire } from "@/lib/satisfaction";
import { nombre } from "@/lib/texte";

type Cible = "atelier" | "beneficiaire";
type Destinataire = { id: string; nom: string; prenoms: string; email: string };
let compteur = 0;

/**
 * Envoi manuel de l'enquête par e-mail : aux participants présents d'un atelier, ou à un bénéficiaire de l'annuaire.
 * Chacun reçoit le message « Questionnaire de satisfaction » (Paramétrage) avec son lien personnel.
 */
export default function EnvoiEnquete({ onEnvoye }: { onEnvoye: (message: string) => void }) {
  const titreId = useId();
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => setOuvert(true)}>Envoyer le questionnaire par e-mail</button>
      <Fenetre ouvert={ouvert} onFermer={() => setOuvert(false)} titreId={titreId} className="modal modal-large">
        {ouvert && <Formulaire titreId={titreId} onFermer={() => setOuvert(false)} onEnvoye={(message) => { setOuvert(false); onEnvoye(message); }} />}
      </Fenetre>
    </>
  );
}

function Formulaire({ titreId, onFermer, onEnvoye }: { titreId: string; onFermer: () => void; onEnvoye: (message: string) => void }) {
  const ids = { cible: useId(), atelier: useId(), beneficiaire: useId(), suggestions: useId() };
  const modele = useModelesMessages().find((modeleDeLaListe) => modeleDeLaListe.id === "satisfaction");
  const ateliers = useSessions().filter((session) => !session.annulee && session.date <= versDateIso(new Date()));
  const avecEmail = beneficiairesConnus().filter((beneficiaire) => beneficiaire.email);
  const [cible, setCible] = useState<Cible>("atelier");
  const [atelierId, setAtelierId] = useState(ateliers[0]?.id ?? "");
  const [nomSaisi, setNomSaisi] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  const atelier = ateliers.find((session) => session.id === atelierId);
  const beneficiaire = avecEmail.find((personne) => nomComplet(personne).toLowerCase() === nomSaisi.trim().toLowerCase());
  const destinataires: Destinataire[] = cible === "atelier"
    ? (atelier ? inscrits(atelier).filter((participant) => participant.presence === "present") : [])
    : beneficiaire ? [{ id: beneficiaire.id, nom: beneficiaire.nom, prenoms: beneficiaire.prenoms, email: beneficiaire.email }] : [];

  function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!modele) return setErreur("Le message « Questionnaire de satisfaction » est introuvable dans Paramétrage › Messages automatiques.");
    if (destinataires.length === 0) {
      return setErreur(cible === "atelier" ? "Aucune personne notée présente à cet atelier : pointez d'abord les présences." : "Choisissez un bénéficiaire de l'annuaire qui a une adresse e-mail.");
    }
    const quand = maintenantIso();
    // TODO : l'API crée un lien personnel par personne et envoie l'e-mail ; ici, le suivi et les questionnaires sont préparés.
    const questionnaires: Questionnaire[] = destinataires.map((destinataire) => ({
      id: `q-envoi-${++compteur}`, beneficiaireId: destinataire.id, jeton: `AVIS-${compteur}`, date: atelier && cible === "atelier" ? atelier.date : versDateIso(new Date()),
      objet: cible === "atelier" ? "atelier" : "rendez-vous", libelle: cible === "atelier" && atelier ? atelier.titre : "Accompagnement RADIMF", agent: cible === "atelier" ? atelier?.animateur : undefined,
    }));
    ajouterQuestionnaires(questionnaires);
    ajouterEnvois(destinataires.map((destinataire, index) => ({
      id: `e-enquete-${questionnaires[index].id}`, quand, destinataire: nomParticipant(destinataire), adresse: emailMasque(destinataire.email),
      beneficiaireId: destinataire.id, type: modele.nom, objet: modele.emailObjet, statut: "attente", tentatives: 1,
      corps: modele.emailCorps.replaceAll("{prénom}", destinataire.prenoms).replaceAll("{lien}", `/avis/${questionnaires[index].jeton}`).replaceAll("{agence}", "RADIMF"),
    })));
    inscrireJournal({ auteur: "Vous", role: "admin", type: "e-mail", action: "Enquête de satisfaction envoyée par e-mail", objet: nombre(destinataires.length, "destinataire") });
    onEnvoye(`Questionnaire envoyé par e-mail à ${nombre(destinataires.length, "personne")} : suivi dans « E-mails envoyés ».`);
  }

  return (
    <form onSubmit={envoyer} noValidate>
      <h2 id={titreId}>Envoyer le questionnaire par e-mail</h2>
      <fieldset className="permissions">
        <legend className="recherche-label">Destinataires</legend>
        {([["atelier", "Les participants présents d'un atelier"], ["beneficiaire", "Un bénéficiaire"]] as [Cible, string][]).map(([valeur, libelle]) => (
          <div key={valeur} className="field-check permission">
            <input id={`${ids.cible}-${valeur}`} type="radio" name={ids.cible} checked={cible === valeur} onChange={() => { setCible(valeur); setErreur(null); }} />
            <label htmlFor={`${ids.cible}-${valeur}`}>{libelle}</label>
          </div>
        ))}
      </fieldset>
      {cible === "atelier" ? (
        <Champ id={ids.atelier} label="Atelier">
          <select id={ids.atelier} value={atelierId} onChange={(evenement) => { setAtelierId(evenement.target.value); setErreur(null); }}>
            {ateliers.map((session) => <option key={session.id} value={session.id}>{session.titre} · {quandSession(session)}</option>)}
          </select>
        </Champ>
      ) : (
        <Champ id={ids.beneficiaire} label="Bénéficiaire (avec une adresse e-mail)">
          <input id={ids.beneficiaire} list={ids.suggestions} autoComplete="off" placeholder="Nom du bénéficiaire" value={nomSaisi}
            onChange={(evenement) => { setNomSaisi(evenement.target.value); setErreur(null); }} />
          <datalist id={ids.suggestions}>
            {avecEmail.map((personne) => <option key={personne.id} value={nomComplet(personne)} />)}
          </datalist>
        </Champ>
      )}
      <p className="hint" aria-live="polite">
        {destinataires.length > 0 ? `${nombre(destinataires.length, "personne recevra", "personnes recevront")} l'e-mail.` : "Aucun destinataire pour le moment."}
      </p>
      {modele && (
        <div className="annonce-apercu">
          <p className="recherche-label">E-mail envoyé (modifiable dans Paramétrage › Messages automatiques)</p>
          <div className="envoi-corps">
            <strong>{apercu(modele.emailObjet)}</strong>
            {"\n\n"}{apercu(modele.emailCorps)}
          </div>
        </div>
      )}
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>Annuler</button>
        <button type="submit" className="btn">Envoyer{destinataires.length > 0 ? ` à ${nombre(destinataires.length, "personne")}` : ""}</button>
      </div>
    </form>
  );
}
