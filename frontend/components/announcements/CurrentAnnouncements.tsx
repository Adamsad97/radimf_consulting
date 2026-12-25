import { cookies } from "next/headers";
import AnnouncementBanners from "@/components/announcements/AnnouncementBanners";
import type { Announcement } from "@/lib/announcements";
import { callApi, SESSION_COOKIE_NAME } from "@/lib/api-client";

/** Annonces en cours, choisies par l'API ; aucune si elle ne répond pas. À placer dans <Suspense>. */
export default async function CurrentAnnouncements() {
  const isSignedIn = (await cookies()).has(SESSION_COOKIE_NAME);
  const [publicResult, ownResult] = await Promise.all([
    callApi<Announcement[]>("GET", "/public-announcements"),
    isSignedIn ? callApi<Announcement[]>("GET", "/my-announcements") : null,
  ]);
  const publicAnnouncements = publicResult.isSuccess ? publicResult.data : [];
  return <AnnouncementBanners publicAnnouncements={publicAnnouncements} ownAnnouncements={ownResult?.isSuccess ? ownResult.data : publicAnnouncements} />;
}
