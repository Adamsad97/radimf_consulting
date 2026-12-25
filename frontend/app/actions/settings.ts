"use server";

import { refresh, updateTag } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import type { Agency } from "@/lib/agency";
import { callApi, type ApiResult } from "@/lib/api-client";
import type { WeekDay } from "@/lib/availability";
import type { NewClosure } from "@/lib/closures";
import { AGENCY_CACHE_TAG } from "@/lib/fetch-agency";
import type { ServiceOfferingDetails } from "@/lib/service-offerings";

/** Paramétrage (administrateur) ; l'API contrôle les valeurs et inscrit chaque changement au journal. */

/** Renvoie les coordonnées telles qu'elles sont enregistrées (téléphone mis en forme). */
export async function updateAgency(agency: Agency) {
  const result = await callApi<{ value: Agency }>("PUT", "/settings/agency", agency);
  updateTag(AGENCY_CACHE_TAG);
  return toActionResult(result);
}

export const updateOpeningHours = async (days: WeekDay[]) => toActionResult(await callApi("PUT", "/settings/opening-hours", { days })).error;

/** Relit la liste affichée, puis renvoie l'erreur, ou null. */
function finishChange(result: ApiResult<unknown>): string | null {
  refresh();
  return toActionResult(result, { 404: "Cet élément a déjà été retiré." }).error;
}

export const addClosure = async (closure: NewClosure) => finishChange(await callApi("POST", "/closures", closure));
export const removeClosure = async (closureId: string) => finishChange(await callApi("DELETE", `/closures/${encodeURIComponent(closureId)}`));
/** Renvoie les jours ajoutés : ceux qui sont passés ou déjà fermés ne le sont pas. */
export async function addPublicHolidays(year: number) {
  const result = await callApi<NewClosure[]>("POST", "/closures/public-holidays", { year });
  refresh();
  return toActionResult(result);
}

const getServiceOfferingPath = (serviceOfferingId: string) => `/service-offerings/${encodeURIComponent(serviceOfferingId)}`;
export const addServiceOffering = async (details: ServiceOfferingDetails) => finishChange(await callApi("POST", "/service-offerings", details));
export const updateServiceOffering = async (serviceOfferingId: string, details: ServiceOfferingDetails) =>
  finishChange(await callApi("PUT", getServiceOfferingPath(serviceOfferingId), details));
export const removeServiceOffering = async (serviceOfferingId: string) => finishChange(await callApi("DELETE", getServiceOfferingPath(serviceOfferingId)));
