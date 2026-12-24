"use server";

import { refresh } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";
import type { TransferableAppointment } from "@/lib/appointments";
import type { Reassignment } from "@/lib/assignments";

/** Affectations : l'API vérifie que la personne est administratrice, inscrit chaque action au journal et prévient les personnes concernées. */

/** Rendez-vous à venir de ces personnes avec leur agent actuel. */
export const previewTransfers = async (beneficiaryIds: string[], agentId: string) =>
  toActionResult(await callApi<TransferableAppointment[]>("POST", "/reassignments/preview", { beneficiaryIds, agentId }));

const OUTDATED_ERROR = "Rien n'a été réaffecté : un créneau vient d'être pris, ou une fiche a changé entre-temps. Fermez cette fenêtre, puis recommencez.";

export async function reassignBeneficiaries(reassignment: Reassignment) {
  const result = await callApi("POST", "/reassignments", reassignment);
  refresh();
  return toActionResult(result, { 404: OUTDATED_ERROR, 409: OUTDATED_ERROR });
}
