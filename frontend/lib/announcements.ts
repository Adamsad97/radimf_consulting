import type { DateOrder } from "@/components/ui/DateSortButton";
import { getToday } from "@/lib/calendar";

/** Annonces : bandeau d'information programmé par l'administrateur, affiché à un public donné entre deux dates incluses. */
export const announcementLevels = { information: "Information", important: "Important" };
export type AnnouncementLevel = keyof typeof announcementLevels;
/** « everyone » : site public et tous les espaces. */
export const announcementAudiences = { everyone: "Tout le monde", beneficiaries: "Bénéficiaires", staff: "Personnel" };
export type AnnouncementAudience = keyof typeof announcementAudiences;

export type AnnouncementDetails = {
  text: string;
  level: AnnouncementLevel;
  audience: AnnouncementAudience;
  firstDay: string;
  lastDay: string;
  /** Lien facultatif vers une page du site (« /ateliers »), avec son texte. */
  linkPath: string | null;
  linkLabel: string | null;
};
export type Announcement = AnnouncementDetails & { id: string };
export type AnnouncementPage = { announcements: Announcement[]; totalCount: number };
export type AnnouncementFilters = { search: string; order: DateOrder; page: number };
export const ANNOUNCEMENTS_PER_PAGE = 5;

export const announcementStatuses = { scheduled: "Programmée", current: "En cours", ended: "Terminée" };
export function getAnnouncementStatus({ firstDay, lastDay }: Announcement): keyof typeof announcementStatuses {
  const today = getToday();
  if (today < firstDay) return "scheduled";
  return today > lastDay ? "ended" : "current";
}

/** Même règle que l'API : une adresse complète, ou « //autre-site », ferait sortir du site. */
const SITE_PATH_PATTERN = /^\/(?![/\\])\S*$/;

/** Première erreur du formulaire, ou null. */
export function findAnnouncementError({ text, firstDay, lastDay, linkPath, linkLabel }: AnnouncementDetails): string | null {
  if (!text) return "Écrivez le texte de l'annonce.";
  if (!firstDay || !lastDay) return "Indiquez les dates de début et de fin.";
  if (lastDay < firstDay) return "La date de fin doit être après la date de début.";
  if ((linkPath || linkLabel) && !(linkLabel && linkPath && SITE_PATH_PATTERN.test(linkPath))) {
    return "Le lien doit avoir un texte et une adresse du site commençant par « / » (ex. : /ateliers).";
  }
  return null;
}
