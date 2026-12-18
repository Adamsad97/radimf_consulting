/** Motifs d'annulation d'un rendez-vous par un agent ou l'administrateur : liste réglée par l'administrateur. */

import { creerListeReglable } from "@/lib/liste-memoire";

export const motifsAnnulation = creerListeReglable([
  "À la demande du bénéficiaire",
  "Bénéficiaire malade ou empêché",
  "Agent indisponible",
  "Démarche déjà réglée",
  "Fermeture exceptionnelle de l'agence",
]);
