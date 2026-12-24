/**
 * Documents du bénéficiaire connecté.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { enDatesDemo } from "@/lib/dates-demo";

/** Document mis à disposition par RADIMF (téléchargeable). */
export type DocumentRadimf = {
  id: string;
  titre: string;
  dossier: string;
  date: string;
  taille: string;
  /**
   * Adresse du fichier. TODO : servir le fichier via l'API, uniquement au
   * bénéficiaire connecté (et non depuis le dossier public).
   */
  url: string;
};

/** Document envoyé par le bénéficiaire : seule la trace est conservée. */
export type Envoi = {
  id: string;
  nom: string;
  dossier: string;
  dateHeure: string;
  etat: "recu" | "verifie";
};

export const libellesEtatEnvoi: Record<Envoi["etat"], string> = {
  recu: "Reçu par RADIMF",
  verifie: "Vérifié",
};

const documents: DocumentRadimf[] = enDatesDemo([
  {
    id: "doc-1",
    titre: "Compte rendu du premier rendez-vous",
    dossier: "RAD-2026-0142",
    date: "5 novembre 2026",
    taille: "1 Ko",
    url: "/documents-exemple/compte-rendu-premier-rendez-vous.pdf",
  },
  {
    id: "doc-2",
    titre: "Liste des pièces à fournir — titre de séjour",
    dossier: "RAD-2026-0142",
    date: "5 novembre 2026",
    taille: "1 Ko",
    url: "/documents-exemple/liste-pieces-titre-sejour.pdf",
  },
]);

const envois: Envoi[] = enDatesDemo([
  {
    id: "env-2",
    nom: "justificatif-domicile.pdf",
    dossier: "RAD-2026-0142",
    dateHeure: "14 novembre 2026 à 10:12",
    etat: "recu",
  },
  {
    id: "env-1",
    nom: "passeport.pdf",
    dossier: "RAD-2026-0142",
    dateHeure: "6 novembre 2026 à 14:32",
    etat: "verifie",
  },
]);

export function documentsDisponibles(): DocumentRadimf[] {
  // TODO : récupérer les documents du bénéficiaire connecté via l'API.
  return documents;
}

export function mesEnvois(): Envoi[] {
  // TODO : récupérer l'historique des envois via l'API.
  return envois;
}
