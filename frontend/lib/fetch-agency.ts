import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { defaultAgency } from "@/lib/agency";
import { callApi, type VisitorRequest } from "@/lib/api-client";
import type { PublicSettings } from "@/lib/public-settings";

export const AGENCY_CACHE_TAG = "agency";
/** Lecture commune à tous les visiteurs : sans leur session ni leur adresse. */
const anonymousRequest: VisitorRequest = { headers: new Headers(), cookies: { get: () => undefined } };
let lastKnownAgency = defaultAgency;

/** Gardées en cache : elles sont sur toutes les pages. Si l'API ne répond pas, les dernières connues restent affichées. */
export async function fetchAgency() {
  "use cache";
  cacheLife("minutes");
  cacheTag(AGENCY_CACHE_TAG);
  const settings = await callApi<PublicSettings>("GET", "/public-settings", undefined, { visitorRequest: anonymousRequest });
  if (settings.isSuccess) lastKnownAgency = settings.data.agency;
  return lastKnownAgency;
}
