/**
 * Modèles des messages automatiques (envoyés par e-mail), définis par l'administrateur.
 * Les informations variables s'écrivent entre accolades : {prénom}, {date}…
 * Utilisable côté serveur et côté client ; l'état modifiable est dans modeles-messages-memoire.ts.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { defaultAgency } from "@/lib/agency";

type Variable = { cle: string; description: string; exemple: string };

/** Informations variables disponibles, avec une valeur d'exemple pour l'aperçu. */
export const variables: Variable[] = [
  { cle: "prénom", description: "Prénom du bénéficiaire", exemple: "Aminata" },
  { cle: "date", description: "Date du rendez-vous", exemple: "jeudi 3 décembre" },
  { cle: "heure", description: "Heure du rendez-vous", exemple: "10 h 00" },
  { cle: "prestation", description: "Type de consultation", exemple: "Accompagnement administratif" },
  { cle: "pièce", description: "Document demandé", exemple: "Justificatif de domicile" },
  { cle: "motif", description: "Motif du refus d'une pièce", exemple: "document illisible" },
  { cle: "lien", description: "Lien personnel (activation, mot de passe, dépôt)", exemple: "radimf.fr/l/Ab3x9" },
  { cle: "agence", description: "Nom de l'agence", exemple: defaultAgency.name },
  { cle: "téléphone", description: "Téléphone de l'agence", exemple: defaultAgency.phoneNumber },
];

export type ModeleMessage = {
  id: string;
  nom: string;
  /** Quand le message part. */
  declencheur: string;
  /** Variables utiles à ce message (proposées en boutons). */
  variables: string[];
  /** Variables indispensables (le message n'a pas de sens sans elles). */
  obligatoires: string[];
  emailObjet: string;
  emailCorps: string;
  /** Dernière modification du texte (« 26 novembre 2026 »). */
  modifieLe: string;
};

export const modelesInitiaux: ModeleMessage[] = [
  {
    id: "confirmation-rdv",
    modifieLe: "12 octobre 2026",
    nom: "Confirmation de rendez-vous",
    declencheur: "Dès qu'un rendez-vous est pris (en ligne ou par un agent).",
    variables: ["prénom", "date", "heure", "prestation", "agence", "téléphone"],
    obligatoires: ["date", "heure"],
    emailObjet: "Votre rendez-vous du {date} est confirmé",
    emailCorps:
      "Bonjour {prénom},\n\nVotre rendez-vous « {prestation} » est confirmé le {date} à {heure}.\n\nVous pouvez le modifier ou l'annuler depuis votre espace, ou en appelant le {téléphone}.\n\nÀ bientôt,\nL'équipe {agence}",
  },
  {
    id: "rappel-rdv",
    modifieLe: "12 octobre 2026",
    nom: "Rappel la veille du rendez-vous",
    declencheur: "La veille du rendez-vous, à 10 h.",
    variables: ["prénom", "date", "heure", "prestation", "agence", "téléphone"],
    obligatoires: ["heure"],
    emailObjet: "Rappel : rendez-vous demain à {heure}",
    emailCorps:
      "Bonjour {prénom},\n\nNous vous rappelons votre rendez-vous « {prestation} » demain, {date} à {heure}.\n\nSi vous ne pouvez pas venir, prévenez-nous au {téléphone}.\n\nL'équipe {agence}",
  },
  {
    id: "modification-rdv",
    modifieLe: "3 novembre 2026",
    nom: "Rendez-vous modifié ou annulé",
    declencheur: "Quand un rendez-vous est déplacé, réaffecté ou annulé.",
    variables: ["prénom", "date", "heure", "prestation", "agence", "téléphone"],
    obligatoires: ["date", "heure"],
    emailObjet: "Votre rendez-vous a été modifié",
    emailCorps:
      "Bonjour {prénom},\n\nVotre rendez-vous « {prestation} » a été modifié. Nouveau créneau : {date} à {heure}.\n\nPour toute question : {téléphone}.\n\nL'équipe {agence}",
  },
  {
    id: "relance-piece",
    modifieLe: "26 novembre 2026",
    nom: "Relance d'une pièce demandée",
    declencheur: "Quand une pièce n'est pas reçue après le délai de relance.",
    variables: ["prénom", "pièce", "lien", "agence", "téléphone"],
    obligatoires: ["pièce"],
    emailObjet: "Document attendu : {pièce}",
    emailCorps:
      "Bonjour {prénom},\n\nPour avancer dans votre dossier, il nous manque : {pièce}.\n\nVous pouvez le déposer en ligne : {lien}\nou l'apporter directement à l'agence.\n\nL'équipe {agence} · {téléphone}",
  },
  {
    id: "piece-refusee",
    modifieLe: "18 novembre 2026",
    nom: "Pièce refusée",
    declencheur: "Quand un agent refuse une pièce reçue.",
    variables: ["prénom", "pièce", "motif", "lien", "agence", "téléphone"],
    obligatoires: ["pièce", "motif"],
    emailObjet: "Document à renvoyer : {pièce}",
    emailCorps:
      "Bonjour {prénom},\n\nLe document « {pièce} » n'a pas pu être accepté : {motif}.\n\nMerci de nous le renvoyer en ligne ({lien}) ou à l'agence.\n\nL'équipe {agence} · {téléphone}",
  },
  {
    id: "invitation",
    modifieLe: "2 septembre 2026",
    nom: "Invitation à créer son compte",
    declencheur: "Quand un agent ou l'administrateur invite une personne.",
    variables: ["prénom", "lien", "agence", "téléphone"],
    obligatoires: ["lien"],
    emailObjet: "Créez votre espace {agence}",
    emailCorps:
      "Bonjour {prénom},\n\n{agence} vous invite à créer votre espace personnel pour suivre vos rendez-vous et vos démarches.\n\nChoisissez votre mot de passe ici : {lien}\nCe lien est valable 7 jours.\n\nL'équipe {agence} · {téléphone}",
  },
  {
    id: "satisfaction",
    modifieLe: "2 décembre 2026",
    nom: "Questionnaire de satisfaction",
    declencheur: "Le lendemain d'un rendez-vous effectué ou d'un atelier suivi (si l'envoi est activé dans Satisfaction).",
    variables: ["prénom", "lien", "agence"],
    obligatoires: ["lien"],
    emailObjet: "Votre avis sur votre accompagnement",
    emailCorps: "Bonjour {prénom},\n\nMerci d'être venu(e) chez {agence}. Votre avis nous aide à améliorer notre accompagnement : une minute suffit.\n\nDonner mon avis : {lien}\n\nVotre réponse est anonyme.\n\nL'équipe {agence}",
  },
  {
    id: "mot-de-passe",
    modifieLe: "2 septembre 2026",
    nom: "Mot de passe oublié",
    declencheur: "Quand une personne demande un nouveau mot de passe.",
    variables: ["prénom", "lien", "agence"],
    obligatoires: ["lien"],
    emailObjet: "Nouveau mot de passe {agence}",
    emailCorps:
      "Bonjour {prénom},\n\nPour choisir un nouveau mot de passe, ouvrez ce lien : {lien}\nIl est valable 1 heure.\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe reste inchangé.\n\nL'équipe {agence}",
  },
];

/** Remplace les variables par leurs valeurs d'exemple (aperçu). */
export function apercu(texte: string): string {
  return texte.replace(/\{([^{}]+)\}/g, (expressionComplete, cle: string) => variables.find((variable) => variable.cle === cle)?.exemple ?? expressionComplete);
}

/** Erreurs d'un texte : variables indispensables absentes, variables inconnues. */
export function erreursTexte(libelle: string, texte: string, obligatoires: string[]): string[] {
  const erreurs: string[] = [];
  if (!texte.trim()) return [`${libelle} : le texte est vide.`];
  const presentes = [...texte.matchAll(/\{([^{}]+)\}/g)].map((correspondance) => correspondance[1]);
  const inconnues = presentes.filter((cle) => !variables.some((variable) => variable.cle === cle));
  if (inconnues.length > 0) erreurs.push(`${libelle} : variable inconnue ${inconnues.map((cleInconnue) => `{${cleInconnue}}`).join(", ")}.`);
  const manquantes = obligatoires.filter((cle) => !presentes.includes(cle));
  if (manquantes.length > 0) erreurs.push(`${libelle} : il manque ${manquantes.map((cleManquante) => `{${cleManquante}}`).join(", ")}.`);
  return erreurs;
}
