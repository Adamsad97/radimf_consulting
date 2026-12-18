/**
 * Motifs de refus d'une pièce : liste définie par l'administrateur, proposée à l'agent
 * quand il refuse un document (le motif est transmis au bénéficiaire : {motif}).
 */

import { creerListeReglable } from "@/lib/liste-memoire";

export const motifsRefus = creerListeReglable([
  "Document illisible",
  "Document expiré",
  "Document incomplet (pages manquantes)",
  "Ce n'est pas le document demandé",
  "Le nom ne correspond pas au bénéficiaire",
  "Photo floue ou mal cadrée",
  "L'original est demandé",
]);

export const useMotifsRefus = motifsRefus.useListe;
