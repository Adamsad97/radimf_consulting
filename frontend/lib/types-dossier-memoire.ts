/**
 * Types de dossier modifiables, gardés en mémoire le temps de la navigation
 * (perdus au rechargement) tant que le back-end n'est pas branché.
 * À utiliser uniquement dans des composants client (hook React).
 */

import { useSyncExternalStore } from "react";
import { typesDossierInitiaux, type TypeDossier } from "@/lib/types-dossier";

let etat: TypeDossier[] = typesDossierInitiaux;
const abonnes = new Set<() => void>();

function sAbonner(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

function publier(suivant: TypeDossier[]) {
  // TODO : enregistrer via l'API (journal d'activité) ; s'applique aux nouveaux dossiers.
  etat = suivant;
  abonnes.forEach((abonne) => abonne());
}

/** Types de dossier à jour (les pages se redessinent après chaque changement). */
export function useTypesDossier(): TypeDossier[] {
  return useSyncExternalStore(sAbonner, () => etat, () => typesDossierInitiaux);
}

export function enregistrerType(type: TypeDossier): void {
  publier(etat.some((typeDossier) => typeDossier.id === type.id) ? etat.map((typeDossier) => (typeDossier.id === type.id ? type : typeDossier)) : [...etat, type]);
}

export function retirerType(id: string): void {
  publier(etat.filter((typeDossier) => typeDossier.id !== id));
}

let compteur = 0;
export function nouvelIdType(): string {
  compteur += 1;
  return `type-n${compteur}`;
}

export function nouvelIdEtape(): string {
  compteur += 1;
  return `etape-n${compteur}`;
}
