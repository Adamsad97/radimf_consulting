/**
 * Motifs d'un créneau bloqué : liste définie par l'administrateur, proposée à l'agent
 * quand il bloque un créneau (il peut aussi choisir « Autre » et écrire le sien).
 */

import { creerListeReglable } from "@/lib/liste-memoire";

export const motifsBlocage = creerListeReglable([
  "Réunion d'équipe",
  "Permanence extérieure",
  "Rendez-vous extérieur",
  "Formation",
  "Tâches administratives",
]);

export const useMotifsBlocage = motifsBlocage.useListe;
