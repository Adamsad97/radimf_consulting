/** Rendez-vous fictifs du tableau de bord du bénéficiaire, tant qu'il ne lit pas l'API. */

import { depuisDateIso, minutesDe } from "@/lib/dates";
import { enDatesDemo } from "@/lib/dates-demo";

/** Un créneau disponible réservé est confirmé immédiatement (pas de validation par un agent). */
type StatutRendezVous = "confirme" | "effectue" | "annule";

type RendezVousBeneficiaire = {
  id: string;
  consultationId: string;
  /** Date au format AAAA-MM-JJ. */
  date: string;
  heure: string;
  statut: StatutRendezVous;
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
function debutDe(rdv: RendezVousBeneficiaire): Date {
  const debut = jourDe(rdv);
  debut.setHours(0, minutesDe(rdv.heure));
  return debut;
}

/** Confirmé et pas encore passé : seul un tel rendez-vous peut être modifié ou annulé. */
export const estAVenir = (rdv: RendezVousBeneficiaire, maintenant: Date) =>
  rdv.statut === "confirme" && debutDe(rdv) > maintenant;
