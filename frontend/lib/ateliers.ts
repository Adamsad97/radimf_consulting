/**
 * Ateliers fictifs, gardés seulement pour l'envoi des enquêtes et les avis tant que la satisfaction n'est pas branchée.
 * Les vrais ateliers : lib/workshops.ts.
 */

import { depuisDateIso } from "@/lib/dates";
import { majuscule, normaliser } from "@/lib/texte";
import { enDatesDemo } from "@/lib/dates-demo";

type Presence = "present" | "absent";

type Participant = {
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

type SessionAtelier = {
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

export const sessionsAteliers: SessionAtelier[] = enDatesDemo([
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

export const inscrits = (session: SessionAtelier) => session.participants.slice(0, session.places);

const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** « 14:00 » → « 14 h », « 15:30 » → « 15 h 30 » (espaces insécables). */
const heure = (horaire: string) => {
  const [heures, minutes] = horaire.split(":");
  return `${Number(heures)}\u00a0h${minutes === "00" ? "" : `\u00a0${minutes}`}`;
};
/** « Jeudi 10 décembre 2026 · 14 h – 16 h » */
export const quandSession = (session: SessionAtelier) => `${majuscule(formatJour.format(depuisDateIso(session.date)))} · ${heure(session.debut)} – ${heure(session.fin)}`;
