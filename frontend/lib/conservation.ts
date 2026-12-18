/**
 * Durées de conservation des données (RGPD), fixées par l'administrateur avec le délégué à la protection des données
 * ou un juriste : AUCUNE valeur par défaut (null = « À définir »), aucune suppression automatique tant qu'elles ne sont pas fixées.
 * Données modifiables en mémoire tant que le back-end n'est pas branché ; TODO : l'API applique ces durées (archivage, anonymisation).
 */

import { useSyncExternalStore } from "react";

export type CleConservation = "dossiersMois" | "comptesMois" | "journalMois";
export type Conservation = Record<CleConservation, number | null>;

export const categoriesConservation: { cle: CleConservation; libelle: string; aide: string }[] = [
  { cle: "dossiersMois", libelle: "Dossiers clôturés", aide: "Après la fin de l'accompagnement : pièces, comptes rendus, échanges." },
  { cle: "comptesMois", libelle: "Comptes de bénéficiaires inactifs", aide: "Sans connexion, rendez-vous ni dossier en cours depuis cette durée." },
  { cle: "journalMois", libelle: "Journal d'activité", aide: "Traces des actions du personnel et des bénéficiaires." },
];

export const BORNES_CONSERVATION = { min: 1, max: 240 };

const depart: Conservation = { dossiersMois: null, comptesMois: null, journalMois: null };
let conservation = depart;
const abonnes = new Set<() => void>();

function abonner(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

export const useConservation = () => useSyncExternalStore(abonner, () => conservation, () => depart);

/** TODO : enregistrer via l'API (journal d'activité). */
export function enregistrerConservation(nouvelle: Conservation): void {
  conservation = nouvelle;
  abonnes.forEach((abonne) => abonne());
}
