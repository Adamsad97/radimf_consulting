"use server";

import { refresh } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { callApi, type ApiResult } from "@/lib/api-client";
import { ANNOUNCEMENTS_PER_PAGE, type AnnouncementDetails, type AnnouncementFilters, type AnnouncementPage } from "@/lib/announcements";

/** Annonces (administrateur) ; l'API inscrit chaque action au journal. */
const getAnnouncementPath = (announcementId: string) => `/announcements/${encodeURIComponent(announcementId)}`;

/** Renvoie l'erreur, ou null ; `refresh` met aussitôt à jour le bandeau de la page. */
function finishChange(result: ApiResult<unknown>): string | null {
  refresh();
  return toActionResult(result, { 404: "Cette annonce n'existe plus." }).error;
}

export async function fetchAnnouncements({ order, page }: AnnouncementFilters) {
  const parameters = new URLSearchParams({ order, page: String(page), pageSize: String(ANNOUNCEMENTS_PER_PAGE) });
  return toActionResult(await callApi<AnnouncementPage>("GET", `/announcements?${parameters}`));
}

export const addAnnouncement = async (details: AnnouncementDetails) => finishChange(await callApi("POST", "/announcements", details));
export const updateAnnouncement = async (announcementId: string, details: AnnouncementDetails) =>
  finishChange(await callApi("PUT", getAnnouncementPath(announcementId), details));
export const removeAnnouncement = async (announcementId: string) => finishChange(await callApi("DELETE", getAnnouncementPath(announcementId)));
