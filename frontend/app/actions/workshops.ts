"use server";

import { refresh } from "next/cache";
import { toActionResult, type ActionResult } from "@/lib/action-result";
import { callApi, type ApiResult } from "@/lib/api-client";
import {
  SESSIONS_PER_PAGE, type NewParticipant, type NewWorkshopSession, type ParticipantPrivateField, type RegistrationResult, type ReminderRecipients, type SessionFilters, type SessionTab,
  type StaffSessionPage, type UpcomingSessionFilters, type UpcomingSessionPage, type WorkshopAttendance, type WorkshopSessionDetails,
} from "@/lib/workshops";

/** Ateliers : l'API vérifie les accès, tient la liste d'attente et prévient chaque personne par e-mail. */
const CLOSED_ERROR = "Cette session a commencé ou est annulée : elle ne peut plus être modifiée.";
const errorTexts = { 404: "Cette session, ou cette personne, n'est plus accessible.", 409: CLOSED_ERROR };
const registrationErrorTexts = { 404: "Cette session n'existe plus.", 409: "Les inscriptions à cette session sont closes." };
const TOO_MANY_REQUESTS_ERROR = "Trop d'inscriptions depuis votre connexion. Réessayez dans quelques minutes, ou appelez l'agence.";

const getSessionPath = (sessionId: string, ...parts: string[]) => `/workshop-sessions/${[sessionId, ...parts].map(encodeURIComponent).join("/")}`;
const getPageParameters = ({ order, page }: UpcomingSessionFilters) => ({ order, page: String(page), pageSize: String(SESSIONS_PER_PAGE) });

/** Page publique. */
export const fetchUpcomingSessions = async (filters: UpcomingSessionFilters) =>
  toActionResult(await callApi<UpcomingSessionPage>("GET", `/public-workshops?${new URLSearchParams(getPageParameters(filters))}`));

export const registerAsVisitor = async (sessionId: string, participant: NewParticipant) =>
  toActionResult(await callApi<RegistrationResult>("POST", `/public-workshops/${encodeURIComponent(sessionId)}/registrations`, participant),
    { ...registrationErrorTexts, 429: TOO_MANY_REQUESTS_ERROR });

/** Relit la liste du bénéficiaire, y compris après un refus : elle n'était peut-être plus à jour. */
function finishMyChange<Data>(result: ApiResult<Data>, texts: Record<number, string>): ActionResult<Data> {
  refresh();
  return toActionResult(result, texts);
}
const getMyRegistrationPath = (sessionId: string) => `/my-workshops/${encodeURIComponent(sessionId)}/registration`;

export const registerMyself = async (sessionId: string, specialNeeds: string) =>
  finishMyChange(await callApi<RegistrationResult>("POST", getMyRegistrationPath(sessionId), { specialNeeds }),
    { ...registrationErrorTexts, 409: "Vous êtes déjà sur la liste, ou les inscriptions à cette session sont closes." });

export const unregisterMyself = async (sessionId: string) =>
  finishMyChange(await callApi("DELETE", getMyRegistrationPath(sessionId)),
    { 404: "Vous n'êtes plus inscrit(e) à cette session.", 409: "Cette session a commencé ou est annulée." }).error;

/** Administrateur : toutes les sessions ; agent : celles qu'il anime. */
export const fetchWorkshopSessions = async ({ tab, ...filters }: SessionFilters) =>
  toActionResult(await callApi<StaffSessionPage>("GET", `/workshop-sessions?${new URLSearchParams({ tab, ...getPageParameters(filters) })}`));

/** Nombre de sessions de chaque onglet ; nul si l'API ne répond pas. */
export async function countWorkshopSessions(): Promise<Record<SessionTab, number> | null> {
  const [upcoming, past] = await Promise.all((["upcoming", "past"] as const).map((tab) => callApi<StaffSessionPage>("GET", `/workshop-sessions?tab=${tab}&pageSize=1`)));
  return upcoming.isSuccess && past.isSuccess ? { upcoming: upcoming.data.totalCount, past: past.data.totalCount } : null;
}

export const openWorkshopSession = async (sessionId: string) =>
  toActionResult(await callApi<WorkshopSessionDetails>("GET", getSessionPath(sessionId)), errorTexts);

const INACTIVE_AGENT_ERROR = "Cet agent n'est plus en activité : choisissez-en un autre.";
export const scheduleSession = async (session: NewWorkshopSession) =>
  toActionResult(await callApi("POST", "/workshop-sessions", session), { 409: INACTIVE_AGENT_ERROR }).error;

export const updateSession = async (sessionId: string, session: NewWorkshopSession) =>
  toActionResult(await callApi("PUT", getSessionPath(sessionId), session), {
    ...errorTexts,
    409: "Modification impossible : la session a commencé, l'agent choisi n'est plus en activité, ou il y a plus d'inscrits que de places.",
  }).error;

export const cancelSession = async (sessionId: string) => toActionResult(await callApi("POST", getSessionPath(sessionId, "cancel")), errorTexts).error;

export const addParticipant = async (sessionId: string, participant: NewParticipant) =>
  toActionResult(await callApi<RegistrationResult>("POST", getSessionPath(sessionId, "registrations"), participant),
    { ...errorTexts, 409: "Cette personne est déjà sur la liste, ou la session a commencé." });

export const removeParticipant = async (sessionId: string, registrationId: string) =>
  toActionResult(await callApi("DELETE", getSessionPath(sessionId, "registrations", registrationId)), errorTexts).error;

export const recordAttendance = async (sessionId: string, registrationId: string, attendance: WorkshopAttendance) =>
  toActionResult(await callApi("PUT", getSessionPath(sessionId, "registrations", registrationId, "attendance"), { attendance }), errorTexts).error;

export const revealParticipantField = async (sessionId: string, registrationId: string, field: ParticipantPrivateField) =>
  toActionResult(await callApi<{ value: string | null }>("POST", getSessionPath(sessionId, "registrations", registrationId, "reveal"), { field }), errorTexts);

export const remindParticipants = async (sessionId: string, recipients: ReminderRecipients, text: string) =>
  toActionResult(await callApi<{ recipientCount: number }>("POST", getSessionPath(sessionId, "reminders"), { recipients, text }),
    { ...errorTexts, 409: "Il n'y a plus personne à relancer, ou la session a commencé." });
