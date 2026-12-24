/**
 * Rendez-vous du bénéficiaire connecté.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { lireDelais } from "@/lib/delais";
import { depuisDateIso, minutesDe } from "@/lib/dates";
import { enDatesDemo } from "@/lib/dates-demo";

/** Un créneau disponible réservé est confirmé immédiatement (pas de validation par un agent). */
type StatutRendezVous = "confirme" | "effectue" | "annule";

export type RendezVousBeneficiaire = {
  id: string;
  consultationId: string;
  /** Date au format AAAA-MM-JJ. */
  date: string;
  heure: string;
  statut: StatutRendezVous;
};

/**
 * Délai minimal avant un rendez-vous pour le modifier ou l'annuler en ligne.
 * Réglé par l'administrateur (lib/delais.ts).
 */
export const DELAI_MODIFICATION_HEURES = lireDelais().modificationHeures;

export const libellesStatut: Record<StatutRendezVous, string> = {
  confirme: "Confirmé",
  effectue: "Effectué",
  annule: "Annulé",
};

export const mesRendezVousFictifs: RendezVousBeneficiaire[] = enDatesDemo([
  { id: "rdv-1", consultationId: "orientation", date: "2026-11-25", heure: "15 h 00", statut: "confirme" },
  { id: "rdv-2", consultationId: "accompagnement", date: "2026-12-03", heure: "10 h 00", statut: "confirme" },
  { id: "rdv-3", consultationId: "accompagnement", date: "2026-11-05", heure: "10 h 00", statut: "effectue" },
  { id: "rdv-4", consultationId: "orientation", date: "2026-10-28", heure: "9 h 00", statut: "annule" },
]);

/** Date (jour) d'un rendez-vous, à minuit. */
export function jourDe(rdv: RendezVousBeneficiaire): Date {
  return depuisDateIso(rdv.date);
}

/** Date et heure exactes d'un rendez-vous. */
export function debutDe(rdv: RendezVousBeneficiaire): Date {
  const debut = jourDe(rdv);
  debut.setHours(0, minutesDe(rdv.heure));
  return debut;
}

/** Confirmé et pas encore passé : seul un tel rendez-vous peut être modifié ou annulé. */
export const estAVenir = (rdv: RendezVousBeneficiaire, maintenant: Date) =>
  rdv.statut === "confirme" && debutDe(rdv) > maintenant;

/** Vrai si le rendez-vous a lieu dans moins de DELAI_MODIFICATION_HEURES. */
export function estTropProche(rdv: RendezVousBeneficiaire, maintenant: Date): boolean {
  const ecart = debutDe(rdv).getTime() - maintenant.getTime();
  return ecart < DELAI_MODIFICATION_HEURES * 60 * 60 * 1000;
}
