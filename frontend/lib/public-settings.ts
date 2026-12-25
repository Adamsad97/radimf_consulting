import type { Agency } from "@/lib/agency";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import type { WeekDay } from "@/lib/availability";

/** Réglages lus sans connexion (`GET /public-settings`) ; seuls ceux déjà utilisés par le site sont décrits. */
export type PublicSettings = {
  agency: Agency;
  openingHours: { days: WeekDay[] };
  timeLimits: { appointmentChangeDeadlineInHours: number; documentReminderInDays: number };
  acceptedDocuments: AcceptedDocuments;
};
