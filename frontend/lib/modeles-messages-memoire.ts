/**
 * Modèles de messages modifiables, gardés en mémoire le temps de la navigation
 * (perdus au rechargement) tant que le back-end n'est pas branché.
 * À utiliser uniquement dans des composants client (hook React).
 */

import { useSyncExternalStore } from "react";
import { modelesInitiaux, type ModeleMessage } from "@/lib/modeles-messages";

let etat: ModeleMessage[] = modelesInitiaux;
const abonnes = new Set<() => void>();

function sAbonner(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

export function useModelesMessages(): ModeleMessage[] {
  return useSyncExternalStore(sAbonner, () => etat, () => modelesInitiaux);
}

export function enregistrerModele(modele: ModeleMessage): void {
  // TODO : enregistrer via l'API (journal d'activité).
  etat = etat.map((modeleDeLaListe) => (modeleDeLaListe.id === modele.id ? modele : modeleDeLaListe));
  abonnes.forEach((abonne) => abonne());
}
