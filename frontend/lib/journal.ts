/**
 * Journal d'activité (supervision de l'administrateur) : qui a fait quoi, et quand.
 * En lecture seule : personne ne peut modifier ni supprimer une entrée.
 * Données fictives tant que le back-end n'est pas branché.
 */

import type { Role } from "@/lib/comptes";
import { enDatesDemo } from "@/lib/dates-demo";

export type TypeAction =
  | "connexion"
  | "compte"
  | "affectation"
  | "rendez-vous"
  | "dossier"
  | "document"
  | "atelier"
  | "e-mail"
  | "parametrage";

export const libellesTypeAction: Record<TypeAction, string> = {
  connexion: "Connexions",
  compte: "Comptes",
  affectation: "Affectations",
  "rendez-vous": "Rendez-vous",
  dossier: "Dossiers",
  document: "Documents",
  atelier: "Ateliers",
  "e-mail": "E-mails",
  parametrage: "Paramétrage",
};

export type EntreeJournal = {
  id: string;
  /** Date et heure ISO (AAAA-MM-JJTHH:MM). */
  quand: string;
  auteur: string;
  role: Role | "beneficiaire" | "systeme";
  type: TypeAction;
  action: string;
  /** Objet concerné : bénéficiaire, dossier, compte… (facultatif). */
  objet?: string;
};

const creerEntree = (id: number, quand: string, auteur: string, role: EntreeJournal["role"], type: TypeAction, action: string, objet?: string): EntreeJournal =>
  ({ id: `j${id}`, quand, auteur, role, type, action, objet });

const entrees: EntreeJournal[] = enDatesDemo([
  // Actions des bénéficiaires dans leur espace (onglet « Bénéficiaires » du journal).
  creerEntree(33, "2026-11-30T19:12", "Aminata K.", "beneficiaire", "document", "Document envoyé en ligne", "RAD-2026-0142 · Trois photos d'identité"),
  creerEntree(34, "2026-11-30T19:05", "Aminata K.", "beneficiaire", "connexion", "Connexion réussie"),
  creerEntree(35, "2026-11-29T10:40", "Ibrahim D.", "beneficiaire", "rendez-vous", "Rendez-vous pris en ligne : mercredi 2 décembre à 9 h 00 (confirmé)"),
  creerEntree(36, "2026-11-28T18:22", "Marie L.", "beneficiaire", "compte", "Compte activé (mot de passe choisi)"),
  creerEntree(37, "2026-11-27T20:03", "Aminata K.", "beneficiaire", "dossier", "Message envoyé à son agent", "RAD-2026-0142"),
  creerEntree(38, "2026-11-27T08:15", "Ibrahim D.", "beneficiaire", "connexion", "Mot de passe oublié : lien de réinitialisation demandé"),
  creerEntree(1, "2026-11-26T15:42", "Vous", "admin", "affectation", "4 bénéficiaires confiés à Karim M. (rendez-vous transférés)", "Paul R."),
  creerEntree(2, "2026-11-26T15:10", "Vous", "admin", "parametrage", "Délais modifiés : relance des pièces 7 → 10 jours"),
  creerEntree(3, "2026-11-26T14:55", "Aïcha D.", "agent", "document", "Pièce reçue à l'agence (original papier)", "RAD-2026-0151 · Acte de naissance"),
  creerEntree(4, "2026-11-26T14:31", "Aïcha D.", "agent", "document", "Pièce validée", "RAD-2026-0142 · Justificatif de domicile"),
  creerEntree(5, "2026-11-26T11:02", "Fatou S.", "agent", "rendez-vous", "Rendez-vous déplacé au jeudi 3 décembre à 14 h 00", "Aminata K."),
  creerEntree(6, "2026-11-26T10:15", "Système", "systeme", "document", "Relance automatique envoyée par e-mail", "RAD-2026-0151 · Acte de naissance"),
  creerEntree(7, "2026-11-26T09:03", "Aïcha D.", "agent", "connexion", "Connexion réussie"),
  creerEntree(8, "2026-11-26T08:58", "Inconnu", "systeme", "connexion", "Échec de connexion (3 tentatives) : compte bloqué 15 minutes", "f.s••••@radimf.exemple"),
  creerEntree(9, "2026-11-26T08:47", "Vous", "admin", "connexion", "Connexion réussie"),
  creerEntree(10, "2026-11-25T17:20", "Karim M.", "agent", "dossier", "Étape validée : Constitution du dossier", "RAD-2026-0160"),
  creerEntree(11, "2026-11-25T16:44", "Vous", "admin", "compte", "Compte désactivé", "Paul R."),
  creerEntree(12, "2026-11-25T16:40", "Vous", "admin", "compte", "Compte agent créé (invitation envoyée)", "Nadia B."),
  creerEntree(13, "2026-11-25T15:05", "Fatou S.", "agent", "rendez-vous", "Rendez-vous programmé pour un nouveau bénéficiaire", "Hawa S."),
  creerEntree(14, "2026-11-25T14:12", "Aïcha D.", "agent", "document", "Pièce refusée : document illisible", "RAD-2026-0142 · Dernier titre de séjour"),
  creerEntree(15, "2026-11-25T11:30", "Karim M.", "agent", "dossier", "Dossier ouvert : Regroupement familial", "RAD-2026-0160 · Samba N."),
  creerEntree(16, "2026-11-25T10:02", "Vous", "admin", "parametrage", "Prestation ajoutée : Médiation interculturelle (1 h 30, 55,50 €)"),
  creerEntree(29, "2026-11-25T13:20", "Fatou S.", "agent", "dossier", "Avis donné sur un dossier partagé", "RAD-2026-0158 · Moussa T."),
  creerEntree(17, "2026-11-25T09:12", "Fatou S.", "agent", "connexion", "Connexion réussie"),
  creerEntree(30, "2026-11-24T17:05", "Karim M.", "agent", "dossier", "Dossier partagé pour avis avec tous les agents", "RAD-2026-0158 · Moussa T."),
  creerEntree(18, "2026-11-24T16:25", "Vous", "admin", "affectation", "Nouveau bénéficiaire créé, non affecté", "Kadiatou S."),
  creerEntree(19, "2026-11-24T15:48", "Aïcha D.", "agent", "rendez-vous", "Rendez-vous marqué « absent »", "Moussa C."),
  creerEntree(20, "2026-11-24T14:00", "Karim M.", "agent", "dossier", "Accompagnement clôturé", "RAD-2026-0087"),
  creerEntree(21, "2026-11-24T10:41", "Vous", "admin", "rendez-vous", "Intervention sur l'agenda de Fatou S. : rendez-vous réaffecté à Aïcha D.", "Léa P."),
  creerEntree(22, "2026-11-24T09:30", "Vous", "admin", "parametrage", "Horaires d'ouverture modifiés : samedi 8 h 30 – 12 h 30"),
  creerEntree(31, "2026-11-21T10:30", "Fatou S.", "agent", "dossier", "Dossier transféré à Aïcha D. (note de transmission jointe)", "RAD-2026-0151 · Ibrahim D."),
  creerEntree(23, "2026-11-20T16:10", "Fatou S.", "agent", "document", "Lien d'envoi sécurisé généré (valable 7 jours)", "RAD-2026-0151"),
  creerEntree(24, "2026-11-20T11:20", "Fatou S.", "agent", "dossier", "Demande de pièce : Justificatif d'hébergement", "RAD-2026-0151"),
  creerEntree(32, "2026-11-20T11:00", "Fatou S.", "agent", "dossier", "Dossier transféré à Aïcha D. (note de transmission jointe, bénéficiaire prévenu)", "RAD-2026-0142 · Aminata K."),
  creerEntree(25, "2026-11-18T09:05", "Fatou S.", "agent", "dossier", "Dossier ouvert : Demande d'asile", "RAD-2026-0151 · Ibrahim D."),
  creerEntree(26, "2026-11-12T14:40", "Vous", "admin", "compte", "Permissions modifiées : Gérer l'agenda des autres agents", "Fatou S."),
  creerEntree(27, "2026-11-05T10:00", "Fatou S.", "agent", "dossier", "Dossier ouvert : Titre de séjour", "RAD-2026-0142 · Aminata K."),
  creerEntree(28, "2026-10-28T15:30", "Vous", "admin", "parametrage", "Étapes modifiées : Titre de séjour (5 étapes)"),
]);

/** Deux journaux séparés : les actions du personnel (et automatiques), et celles des bénéficiaires. */
export type PublicJournal = "personnel" | "beneficiaires";
export const libellesPublicJournal: Record<PublicJournal, string> = { personnel: "Personnel", beneficiaires: "Bénéficiaires" };
export const publicDe = (entree: EntreeJournal): PublicJournal => (entree.role === "beneficiaire" ? "beneficiaires" : "personnel");

/**
 * Journal toujours du plus récent au plus ancien, quel que soit l'ordre d'inscription
 * (tri stable : à la même minute, la dernière inscrite reste en premier).
 * TODO : récupérer le journal via l'API, déjà trié et paginé.
 */
export function lireJournal(): EntreeJournal[] {
  return [...entrees].sort((premiere, seconde) => seconde.quand.localeCompare(premiere.quand));
}

let numero = entrees.length;

/**
 * Inscrit une action au journal (transfert, partage, avis, réaffectation…).
 * À appeler dans un gestionnaire d'événement (lit l'heure courante).
 * TODO : inscrite par l'API elle-même, qui seule fait foi.
 */
export function inscrireJournal(entree: Omit<EntreeJournal, "id" | "quand">): void {
  const maintenant = new Date();
  const surDeuxChiffres = (nombre: number) => String(nombre).padStart(2, "0");
  const quand = `${maintenant.getFullYear()}-${surDeuxChiffres(maintenant.getMonth() + 1)}-${surDeuxChiffres(maintenant.getDate())}T${surDeuxChiffres(maintenant.getHours())}:${surDeuxChiffres(maintenant.getMinutes())}`;
  numero += 1;
  entrees.unshift({ ...entree, id: `j${numero}`, quand });
}

/** Personnes présentes dans une liste d'entrées (pour le filtre). */
export function auteursJournal(liste: EntreeJournal[]): string[] {
  return [...new Set(liste.map((entree) => entree.auteur))];
}

export type PeriodeJournal = "7j" | "30j" | "tout";

export const libellesPeriodeJournal: Record<PeriodeJournal, string> = {
  "7j": "7 derniers jours",
  "30j": "30 derniers jours",
  tout: "Tout",
};
