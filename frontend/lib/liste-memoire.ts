/**
 * Liste de libellés réglée par l'administrateur (motifs de refus, motifs de créneau bloqué…).
 * Données fictives tant que le back-end n'est pas branché ; état modifiable en mémoire (client).
 */

import { useSyncExternalStore } from "react";

type ListeReglable = {
  initiaux: string[];
  /** Liste à jour (à utiliser dans un composant client). */
  useListe: () => string[];
  enregistrer: (liste: string[]) => void;
};

export function creerListeReglable(initiaux: string[]): ListeReglable {
  let etat = initiaux;
  const abonnes = new Set<() => void>();
  const sAbonner = (abonne: () => void) => {
    abonnes.add(abonne);
    return () => abonnes.delete(abonne);
  };
  return {
    initiaux,
    useListe: () => useSyncExternalStore(sAbonner, () => etat, () => initiaux),
    enregistrer: (liste) => {
      // TODO : enregistrer via l'API (journal d'activité).
      etat = liste;
      abonnes.forEach((abonne) => abonne());
    },
  };
}

/** Erreurs d'une liste de libellés : au moins un, aucun vide, pas de doublon. */
export function erreursListe(liste: string[]): string[] {
  const erreurs: string[] = [];
  if (liste.length === 0) erreurs.push("Gardez au moins un motif.");
  if (liste.some((element) => !element.trim())) erreurs.push("Un motif est vide.");
  const normalises = liste.map((element) => element.trim().toLowerCase()).filter(Boolean);
  if (new Set(normalises).size !== normalises.length) erreurs.push("Deux motifs sont identiques.");
  return erreurs;
}
