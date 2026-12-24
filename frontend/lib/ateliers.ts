/**
 * Ateliers : sessions programmées par l'administrateur, inscriptions, liste d'attente et présences.
 * Les participants sont gardés dans l'ordre d'inscription : les `places` premiers sont inscrits, les suivants
 * en liste d'attente. Une désinscription fait donc monter automatiquement le premier en attente.
 * Données fictives, modifiables en mémoire, tant que le back-end n'est pas branché ; hook : lib/ateliers-memoire.ts.
 */

import { depuisDateIso } from "@/lib/dates";
import { majuscule, normaliser } from "@/lib/texte";
import { enDatesDemo } from "@/lib/dates-demo";

export type Presence = "present" | "absent";

export type Participant = {
  id: string;
  prenoms: string;
  nom: string;
  /** Obligatoire : confirmation, rappel de la veille, place libérée, relances. */
  email: string;
  telephone?: string;
  /** Besoin particulier signalé à l'inscription (accessibilité, interprète…). */
  besoin?: string;
  /** Inscrit par l'agence (téléphone, accueil) plutôt que depuis son espace. */
  parAgence?: boolean;
  presence?: Presence;
};

export type SessionAtelier = {
  id: string;
  titre: string;
  description: string;
  /** AAAA-MM-JJ */
  date: string;
  debut: string;
  fin: string;
  lieu: string;
  animateur: string;
  places: number;
  participants: Participant[];
  annulee?: boolean;
  /** Dernière relance manuelle par e-mail (ISO, auteur, nombre de destinataires). */
  derniereRelance?: { quand: string; par: string; nombre: number };
};

export const nomParticipant = (participant: Pick<Participant, "prenoms" | "nom">) => `${participant.prenoms} ${participant.nom}`;

/** Bénéficiaire connecté (démonstration) : ses coordonnées pré-remplissent l'inscription. TODO : lu dans la session. */
export const BENEFICIAIRE_CONNECTE = { id: "b-1", prenoms: "Aminata", nom: "K.", telephone: "06 12 34 56 14", email: "aminata@exemple.fr" };

const participantsFictifs = (noms: string[]): Participant[] =>
  noms.map((nomComplet, index) => {
    const [prenoms, nom] = nomComplet.split(" ");
    return { id: `p-${prenoms}-${index}`, prenoms, nom, email: `${normaliser(prenoms)}.${normaliser(nom).replace(".", "")}@exemple.fr`,
      telephone: `06 ${20 + index} 45 78 ${30 + index}`, parAgence: index % 3 === 2,
      besoin: index === 1 ? "Accès en fauteuil roulant" : undefined };
  });

const sessionsInitiales: SessionAtelier[] = enDatesDemo([
  { id: "at-1", titre: "Mes démarches en ligne", description: "Créer ses comptes (impots.gouv, Ameli, CAF), retrouver ses identifiants, déposer un document.",
    date: "2026-12-10", debut: "14:00", fin: "16:00", lieu: "Agence RADIMF, Poitiers", animateur: "Aïcha D.", places: 8,
    participants: participantsFictifs(["Ibrahim D.", "Fatoumata B.", "Karim N.", "Awa S.", "Omar T.", "Leïla C.", "Moussa A.", "Hawa K.", "Bakary M.", "Inès Y."]) },
  { id: "at-2", titre: "Comprendre ses courriers administratifs", description: "Lire un courrier, repérer les délais et la pièce demandée, préparer sa réponse.",
    date: "2026-12-17", debut: "10:00", fin: "12:00", lieu: "Agence RADIMF, Poitiers", animateur: "Karim M.", places: 10,
    participants: participantsFictifs(["Mariam D.", "Youssouf F.", "Sofia N."]) },
  { id: "at-3", titre: "Protéger ses informations personnelles", description: "Reconnaître une arnaque, choisir un mot de passe, partager un document en sécurité.",
    date: "2027-01-14", debut: "14:00", fin: "15:30", lieu: "En visioconférence", animateur: "Aïcha D.", places: 12, participants: [] },
  { id: "at-4", titre: "Préparer son rendez-vous à la préfecture", description: "Les pièces à réunir, la prise de rendez-vous, les questions à poser.",
    date: "2026-11-19", debut: "14:00", fin: "16:00", lieu: "Agence RADIMF, Poitiers", animateur: "Karim M.", places: 6,
    participants: [BENEFICIAIRE_CONNECTE, ...participantsFictifs(["Ali B.", "Nadia S.", "Ousmane T.", "Salimata Z."])].map((participant, index) => ({ ...participant, presence: index === 3 ? "absent" : "present" })) },
  { id: "at-5", titre: "Mes démarches en ligne", description: "Créer ses comptes, retrouver ses identifiants, déposer un document.",
    date: "2026-11-05", debut: "14:00", fin: "16:00", lieu: "Agence RADIMF, Poitiers", animateur: "Aïcha D.", places: 8,
    participants: participantsFictifs(["Abdoulaye C.", "Aïcha M.", "Mohamed K."]) },
  { id: "at-6", titre: "Budget et aides au logement", description: "Faire le point sur ses aides, simuler ses droits, préparer un dossier.",
    date: "2026-12-03", debut: "10:00", fin: "12:00", lieu: "Agence RADIMF, Poitiers", animateur: "Karim M.", places: 8, participants: [], annulee: true },
]);

let sessions = sessionsInitiales;
const abonnes = new Set<() => void>();

export function abonnerSessions(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}
export const listeSessions = () => sessions;
export const sessionsDeDepart = () => sessionsInitiales;

/** Crée ou modifie une session. TODO : via l'API, qui prévient les inscrits d'un changement. */
export function enregistrerSession(session: SessionAtelier): void {
  sessions = sessions.some((existante) => existante.id === session.id)
    ? sessions.map((existante) => (existante.id === session.id ? session : existante))
    : [session, ...sessions];
  abonnes.forEach((abonne) => abonne());
}

const modifierParticipants = (session: SessionAtelier, participants: Participant[]) => enregistrerSession({ ...session, participants });

let compteur = 0;
export const nouvelIdAtelier = () => `at-n${++compteur}`;

export const inscrits = (session: SessionAtelier) => session.participants.slice(0, session.places);
export const enAttente = (session: SessionAtelier) => session.participants.slice(session.places);
export const placesRestantes = (session: SessionAtelier) => Math.max(0, session.places - session.participants.length);
/** Même adresse e-mail, ou même prénom et nom : la personne est déjà sur la liste (inscrite ou en attente). */
export const dejaSurLaListe = (session: SessionAtelier, personne: Pick<Participant, "prenoms" | "nom" | "email">) =>
  session.participants.some((participant) => normaliser(participant.email) === normaliser(personne.email) ||
    normaliser(nomParticipant(participant)) === normaliser(nomParticipant(personne)));

const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** « 14:00 » → « 14 h », « 15:30 » → « 15 h 30 » (espaces insécables). */
const heure = (horaire: string) => {
  const [heures, minutes] = horaire.split(":");
  return `${Number(heures)}\u00a0h${minutes === "00" ? "" : `\u00a0${minutes}`}`;
};
/** « Jeudi 10 décembre 2026 · 14 h – 16 h » */
export const quandSession = (session: SessionAtelier) => `${majuscule(formatJour.format(depuisDateIso(session.date)))} · ${heure(session.debut)} – ${heure(session.fin)}`;

export const positionDe = (session: SessionAtelier, participantId: string) => session.participants.findIndex((participant) => participant.id === participantId);

/** Inscrit une personne ; renvoie « attente » si la session est complète. */
export function inscrire(session: SessionAtelier, participant: Participant): "inscrit" | "attente" {
  modifierParticipants(session, [...session.participants, participant]);
  return session.participants.length < session.places ? "inscrit" : "attente";
}

/** Retire une personne ; renvoie le nom de la personne en attente qui obtient la place libérée, s'il y en a une. */
export function desinscrire(session: SessionAtelier, participantId: string): string | null {
  const libereUnePlace = positionDe(session, participantId) < session.places;
  modifierParticipants(session, session.participants.filter((participant) => participant.id !== participantId));
  const promu = enAttente(session)[0];
  return libereUnePlace && promu ? nomParticipant(promu) : null;
}

export function noterPresence(session: SessionAtelier, participantId: string, presence: Presence): void {
  modifierParticipants(session, session.participants.map((participant) => (participant.id === participantId ? { ...participant, presence } : participant)));
}

export type EtatSession = "annulee" | "passee" | "complete" | "ouverte";
export const libellesEtatSession: Record<EtatSession, string> = { annulee: "Annulée", passee: "Terminée", complete: "Complète", ouverte: "Places disponibles" };
export const etatSession = (session: SessionAtelier, aujourdhui: string): EtatSession =>
  session.annulee ? "annulee" : session.date < aujourdhui ? "passee" : placesRestantes(session) === 0 ? "complete" : "ouverte";

/** Erreurs du formulaire de session. Les places ne descendent pas sous le nombre d'inscrits (ils seraient renvoyés en attente). */
export function erreursSession(session: Omit<SessionAtelier, "id" | "participants">, dejaInscrits: number): string | null {
  if (!session.titre.trim()) return "Donnez un titre à l'atelier.";
  if (!session.date || !session.debut || !session.fin) return "Indiquez la date et les horaires.";
  if (session.fin <= session.debut) return "L'heure de fin doit être après l'heure de début.";
  if (!session.lieu.trim()) return "Indiquez le lieu.";
  if (!Number.isInteger(session.places) || session.places < 1) return "Indiquez un nombre de places (au moins 1).";
  if (session.places < dejaInscrits) return `${dejaInscrits} personnes sont déjà inscrites : gardez au moins ${dejaInscrits} places.`;
  return null;
}
