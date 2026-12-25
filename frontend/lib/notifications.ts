import type { NomPictogramme } from "@/components/icones/Pictogramme";

export type Notification = {
  id: string;
  kind: keyof typeof notificationIcons;
  text: string;
  /** Page du site à ouvrir. */
  path: string;
  readAt: string | null;
  createdAt: string;
};
export type NotificationPage = { notifications: Notification[]; totalCount: number; unreadCount: number };
export type NotificationFilters = { search: string; order: "newest" | "oldest"; page: number };

export const notificationIcons = {
  appointment: "calendrier",
  case_file: "dossier",
  document: "document",
  message: "message",
  assignment: "personne",
  workshop: "diplome",
  survey: "etoile",
  information: "cloche",
} as const satisfies Record<string, NomPictogramme>;

export const NOTIFICATIONS_PER_PAGE = 5;
