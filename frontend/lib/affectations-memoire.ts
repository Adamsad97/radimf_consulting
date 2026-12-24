/**
 * Affectations modifiables, gardées en mémoire le temps de la navigation
 * (perdues au rechargement) tant que le back-end n'est pas branché.
 * À utiliser uniquement dans des composants client (hook React).
 */

import { useSyncExternalStore } from "react";
import { NON_AFFECTES, affectationsInitiales, type Affectations } from "@/lib/affectations";

const initiales = affectationsInitiales();
let etat: Affectations = initiales;
const abonnes = new Set<() => void>();

function sAbonner(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

/**
 * Affectations à jour : les pages se redessinent après chaque changement
 * (y compris une page conservée en arrière-plan par Next.js).
 */
export function useAffectations(): Affectations {
  // TODO : récupérer les affectations via l'API.
  return useSyncExternalStore(sAbonner, () => etat, () => initiales);
}

/** Confie des bénéficiaires à un agent (null : non affectés, à affecter plus tard). */
export function confier(ids: string[], agentId: string | null): void {
  // TODO : enregistrer via l'API (agents et bénéficiaires prévenus, journal d'activité).
  etat = { ...etat, ...Object.fromEntries(ids.map((id) => [id, agentId])) };
  abonnes.forEach((abonne) => abonne());
}

type CreneauCommunique = { nom: string; date: string; heure: string; agent: string };
let dernierRecap: CreneauCommunique[] = [];

/** Rendez-vous fixés lors de la dernière réaffectation (à communiquer aux bénéficiaires). */
export function retenirRecapitulatif(recap: CreneauCommunique[]): void {
  dernierRecap = recap;
}

export function dernierRecapitulatif(): CreneauCommunique[] {
  return dernierRecap;
}

/** Groupe d'un bénéficiaire (son agent, ou NON_AFFECTES). */
export function groupeDe(beneficiaireId: string): string {
  return etat[beneficiaireId] ?? NON_AFFECTES;
}

