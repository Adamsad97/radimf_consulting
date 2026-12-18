/**
 * Coordonnées corrigées pendant la navigation (fiche, adresse d'un e-mail en échec), partagées par l'annuaire,
 * la fiche et le suivi des e-mails. Perdues au rechargement tant que le back-end n'est pas branché.
 */

import { useSyncExternalStore } from "react";
import type { Beneficiaire } from "@/lib/beneficiaires";

type Coordonnees = Pick<Beneficiaire, "nom" | "prenoms" | "telephone" | "email" | "anonymiseLe">;

let corrections: Record<string, Partial<Coordonnees>> = {};
const depart: typeof corrections = {};
const abonnes = new Set<() => void>();

function abonner(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

/** Enregistre une correction de coordonnées. TODO : via l'API (journal d'activité). */
export function corrigerCoordonnees(beneficiaireId: string, changements: Partial<Coordonnees>): void {
  corrections = { ...corrections, [beneficiaireId]: { ...corrections[beneficiaireId], ...changements } };
  abonnes.forEach((abonne) => abonne());
}

/** Applique les corrections en cours à des bénéficiaires (liste ou fiche). */
export function useCoordonneesCorrigees() {
  const actuelles = useSyncExternalStore(abonner, () => corrections, () => depart);
  return <T extends Beneficiaire>(beneficiaire: T): T => ({ ...beneficiaire, ...actuelles[beneficiaire.id] });
}
