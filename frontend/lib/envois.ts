/**
 * Suivi des e-mails envoyés par la plateforme (confirmations, rappels, relances, ateliers…) : remis, en attente, en échec.
 * Données fictives, modifiables en mémoire, tant que le back-end n'est pas branché ; hook : lib/envois-memoire.ts.
 * TODO : l'API remplit ce suivi à partir des retours du service d'envoi (remise, rejet, boîte pleine…).
 */

import { enDatesDemo } from "@/lib/dates-demo";

export type StatutEnvoi = "envoye" | "attente" | "echec" | "annule";
export const libellesStatutEnvoi: Record<StatutEnvoi, string> = { envoye: "Envoyé", attente: "En attente", echec: "Échec", annule: "Annulé" };

export type Envoi = {
  id: string;
  /** AAAA-MM-JJTHH:MM : envoi (ou heure prévue s'il est en attente). */
  quand: string;
  destinataire: string;
  /** Adresse masquée : seule la première lettre et le domaine sont visibles. */
  adresse: string;
  /** Fiche du bénéficiaire, pour corriger son adresse. */
  beneficiaireId?: string;
  /** Type de message (nom du message automatique, ou « Relance manuelle »…). */
  type: string;
  objet: string;
  corps: string;
  statut: StatutEnvoi;
  motifEchec?: string;
  tentatives: number;
};

const envoi = (id: string, quand: string, destinataire: string, adresse: string, type: string, objet: string, corps: string,
  statut: StatutEnvoi = "envoye", autres: Partial<Envoi> = {}): Envoi =>
  ({ id, quand, destinataire, adresse, type, objet, corps, statut, tentatives: 1, ...autres });

const envoisInitiaux: Envoi[] = enDatesDemo([
  envoi("e-1", "2026-12-01T18:00", "Aminata K.", "a.k••••@exemple.fr", "Rappel la veille du rendez-vous", "Rappel : votre rendez-vous demain",
    "Bonjour Aminata, nous vous rappelons votre rendez-vous demain, mercredi 2 décembre à 10 h, à l'agence RADIMF.", "attente", { beneficiaireId: "b-1" }),
  envoi("e-2", "2026-12-01T18:00", "Ibrahim D.", "i.d••••@exemple.fr", "Rappel la veille du rendez-vous", "Rappel : votre rendez-vous demain",
    "Bonjour Ibrahim, nous vous rappelons votre rendez-vous demain, mercredi 2 décembre à 14 h, à l'agence RADIMF.", "attente", { beneficiaireId: "b-2" }),
  envoi("e-3", "2026-12-01T10:32", "Karim D.", "k.d••••@exemple.fr", "Relance d'une pièce demandée", "Il nous manque un document",
    "Bonjour Karim, il nous manque « Justificatif de domicile ». Déposez-le en ligne ou apportez-le à l'agence.", "echec",
    { motifEchec: "Adresse introuvable : l'adresse est sans doute mal écrite", beneficiaireId: "bf-51" }),
  envoi("e-4", "2026-12-01T09:15", "Fatoumata B.", "f.b••••@exemple.fr", "Confirmation de rendez-vous", "Votre rendez-vous est confirmé",
    "Bonjour Fatoumata, votre rendez-vous (Orientation initiale) est confirmé le jeudi 3 décembre à 9 h 30.", "envoye", { beneficiaireId: "bf-7" }),
  envoi("e-5", "2026-11-30T17:40", "Leïla C.", "l.c••••@exemple.fr", "Rappel la veille du rendez-vous", "Rappel : votre rendez-vous demain",
    "Bonjour Leïla, nous vous rappelons votre rendez-vous demain, mardi 1er décembre à 11 h.", "echec",
    { motifEchec: "Boîte de réception pleine", tentatives: 2, beneficiaireId: "bf-68" }),
  envoi("e-6", "2026-11-30T14:05", "Omar T.", "o.t••••@exemple.fr", "Atelier : inscription", "Inscription confirmée : Mes démarches en ligne",
    "Bonjour Omar, votre inscription à l'atelier « Mes démarches en ligne » du jeudi 10 décembre à 14 h est confirmée.", "echec",
    { motifEchec: "Refusé par le serveur du destinataire" }),
  envoi("e-7", "2026-11-30T11:20", "Mariam D.", "m.d••••@exemple.fr", "Invitation à créer son compte", "Créez votre espace RADIMF",
    "Bonjour Mariam, créez votre espace pour suivre vos démarches (lien valable 7 jours)."),
  envoi("e-8", "2026-11-29T16:48", "Ibrahim D.", "i.d••••@exemple.fr", "Pièce refusée", "Un document est à renvoyer",
    "Bonjour Ibrahim, « Acte de naissance » n'a pas pu être accepté (document illisible). Merci de le renvoyer.", "envoye", { beneficiaireId: "b-2" }),
  envoi("e-9", "2026-11-28T09:02", "Awa S.", "a.s••••@exemple.fr", "Relance manuelle", "Rappel : atelier Mes démarches en ligne",
    "Bonjour, nous vous rappelons l'atelier « Mes démarches en ligne » : jeudi 10 décembre 2026 · 14 h – 16 h."),
  envoi("e-10", "2026-11-27T15:30", "Aminata K.", "a.k••••@exemple.fr", "Rendez-vous modifié ou annulé", "Votre rendez-vous a changé",
    "Bonjour Aminata, votre rendez-vous a changé. Nouveau créneau : mercredi 2 décembre à 10 h.", "envoye", { beneficiaireId: "b-1" }),
  envoi("e-11", "2026-11-26T08:45", "Youssouf F.", "y.f••••@exemple.fr", "Mot de passe oublié", "Choisir un nouveau mot de passe",
    "Bonjour, pour choisir un nouveau mot de passe, suivez ce lien (valable 1 heure)."),
  envoi("e-12", "2026-11-25T10:10", "Sofia N.", "s.n••••@exemple.fr", "Confirmation de rendez-vous", "Votre rendez-vous est confirmé",
    "Bonjour Sofia, votre rendez-vous (Accompagnement administratif) est confirmé le lundi 30 novembre à 15 h."),
], "2026-12-03");

let envois = envoisInitiaux;
const abonnes = new Set<() => void>();

export function abonnerEnvois(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}
export const listeEnvois = () => envois;
export const envoisDeDepart = () => envoisInitiaux;

function modifier(id: string, changements: Partial<Envoi>): void {
  envois = envois.map((existant) => (existant.id === id ? { ...existant, ...changements } : existant));
  abonnes.forEach((abonne) => abonne());
}

/**
 * Renvoie un message en échec : il repart dans la file d'attente (nouvelle tentative),
 * éventuellement vers une adresse corrigée (affichée masquée). TODO : via l'API.
 */
export function renvoyer(envoiARenvoyer: Envoi, maintenant: string, adresse = envoiARenvoyer.adresse): void {
  modifier(envoiARenvoyer.id, { statut: "attente", quand: maintenant, adresse, motifEchec: undefined, tentatives: envoiARenvoyer.tentatives + 1 });
}

/** Ajoute des messages au suivi (envoi manuel : enquête de satisfaction…). TODO : l'API les envoie et remplit le suivi. */
export function ajouterEnvois(nouveaux: Envoi[]): void {
  envois = [...nouveaux, ...envois];
  abonnes.forEach((abonne) => abonne());
}

/** Annule un message encore en attente : il ne partira pas. TODO : via l'API. */
export const annulerEnvoi = (id: string) => modifier(id, { statut: "annule" });
