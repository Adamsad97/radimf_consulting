import type { DateOrder } from "@/components/ui/DateSortButton";
import type { ContactDetails, PersonName } from "@/lib/person";

/** Atelier à une date donnée. Les personnes inscrites après les `capacity` premières sont en liste d'attente. */
export type WorkshopSession = {
  id: string;
  title: string;
  description: string;
  day: string;
  startTime: string;
  endTime: string;
  location: string;
  capacity: number;
  facilitatorName: string;
  isCancelled: boolean;
  /** Inscriptions et modifications possibles : jusqu'au début de l'atelier. */
  isOpen: boolean;
  registeredCount: number;
  waitingCount: number;
};
export type UpcomingSessionPage = { sessions: WorkshopSession[]; totalCount: number };
/** `registration` : nul si la personne connectée n'est pas inscrite ; `waitingRank` : nul si elle a une place. */
export type MyWorkshopSession = WorkshopSession & { registration: { waitingRank: number | null } | null };

export type ManualReminder = { sentAt: string; authorName: string; recipientCount: number };
/** Session vue par l'animateur ou l'administrateur. */
export type StaffWorkshopSession = WorkshopSession & {
  facilitatorId: string;
  lastManualReminder: ManualReminder | null;
  isAttendanceOpen: boolean;
};
export type StaffSessionPage = { sessions: StaffWorkshopSession[]; totalCount: number };

export type WorkshopAttendance = "present" | "absent";
export type WorkshopRegistration = PersonName & {
  id: string;
  maskedEmail: string;
  maskedPhoneNumber: string | null;
  specialNeeds: string;
  isAddedByAgency: boolean;
  isOnWaitingList: boolean;
  attendance: WorkshopAttendance | null;
};
export type WorkshopSessionDetails = StaffWorkshopSession & { registrations: WorkshopRegistration[] };
export type ParticipantPrivateField = "email" | "phoneNumber";

/** Saisie du formulaire de l'administrateur. */
export type NewWorkshopSession = Pick<WorkshopSession, "title" | "description" | "day" | "startTime" | "endTime" | "location" | "capacity"> & { facilitatorId: string };
export type NewParticipant = ContactDetails & { specialNeeds: string };
export type RegistrationResult = { isOnWaitingList: boolean };

export const reminderRecipients = {
  registered: "Les inscrits",
  waiting: "La liste d'attente",
  everyone: "Les inscrits et la liste d'attente",
};
export type ReminderRecipients = keyof typeof reminderRecipients;

export const sessionTabs = { upcoming: "À venir", past: "Terminées et annulées" };
export type SessionTab = keyof typeof sessionTabs;
export type UpcomingSessionFilters = { search: string; order: DateOrder; page: number };
export type SessionFilters = UpcomingSessionFilters & { tab: SessionTab };

export const SESSIONS_PER_PAGE = 5;
/** Limites de l'API. */
export const MAXIMUM_CAPACITY = 50;
export const MAXIMUM_REMINDER_LENGTH = 500;

export const isFull = ({ registeredCount, capacity }: WorkshopSession) => registeredCount >= capacity;
