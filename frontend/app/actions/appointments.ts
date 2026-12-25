"use server";

import { toActionResult, type ActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";
import type { AgentSlotSearch, Appointment, Attendance, DaySlots, NewAppointment, SlotChoice } from "@/lib/appointments";
import type { WeekDay } from "@/lib/availability";

/** Rendez-vous vus par le personnel : l'API vérifie les droits, prévient les personnes et inscrit chaque action au journal. */
const NOT_FOUND_ERROR = "Ce rendez-vous n'est plus accessible : il a pu être confié à un autre agent.";

const changeAppointment = async (appointmentId: string, action: string, body: object, conflictError: string) =>
  toActionResult(await callApi("POST", `/appointments/${encodeURIComponent(appointmentId)}/${action}`, body), {
    403: "Votre compte n'a pas la permission de réaffecter un rendez-vous.", 404: NOT_FOUND_ERROR, 409: conflictError,
  }).error;

/** Créneaux d'un agent, seulement pour les jours où l'on peut réserver. */
export const fetchAgentSlots = async (search: AgentSlotSearch, firstDay: string, lastDay: string) =>
  toActionResult(await callApi<DaySlots[]>("GET", `/appointments/available-slots?${new URLSearchParams({ ...search, firstDay, lastDay })}`));

export type AgendaWeek = { appointments: Appointment[]; workDays: WeekDay[] };

/** `isOwnAgenda` : comprend les rendez-vous d'un collègue suspendu que l'agent remplace. */
export async function fetchAgendaWeek(agentId: string, isOwnAgenda: boolean, firstDay: string, lastDay: string): Promise<ActionResult<AgendaWeek>> {
  const [appointments, workWeek] = await Promise.all([
    callApi<Appointment[]>("GET", `/appointments?${new URLSearchParams({ firstDay, lastDay, ...(!isOwnAgenda && { agentId }) })}`),
    callApi<{ days: WeekDay[] }>("GET", `/availability/agents/${encodeURIComponent(agentId)}/week`),
  ]);
  if (!appointments.isSuccess) return toActionResult(appointments);
  if (!workWeek.isSuccess) return toActionResult(workWeek);
  return { error: null, data: { appointments: appointments.data, workDays: workWeek.data.days } };
}

/** `isSlotTaken` : le créneau vient d'être pris, il faut en choisir un autre. */
export async function scheduleAppointment(newAppointment: NewAppointment): Promise<{ error: string | null; isSlotTaken: boolean }> {
  const result = await callApi("POST", "/appointments", newAppointment);
  return {
    isSlotTaken: !result.isSuccess && result.status === 409,
    error: toActionResult(result, {
      403: "Votre compte n'a pas la permission de programmer un rendez-vous pour un collègue.",
      404: "Cette personne ou cette consultation n'est plus disponible.",
      409: "Ce créneau n'est plus libre : choisissez-en un autre.",
    }).error,
  };
}

export const moveAppointment = async (appointmentId: string, slot: SlotChoice) =>
  changeAppointment(appointmentId, "move", slot, "Ce créneau n'est plus libre, ou ce rendez-vous ne peut plus être modifié.");

export const reassignAppointment = async (appointmentId: string, agentId: string, slot: SlotChoice | null) =>
  changeAppointment(appointmentId, "reassign", { agentId, ...slot },
    "Cet agent n'est pas libre à ce moment-là : choisissez aussi un autre créneau.");

export const cancelAppointment = async (appointmentId: string, reason: string) =>
  changeAppointment(appointmentId, "cancel", { reason }, "Ce rendez-vous ne peut plus être annulé.");

export const recordAttendance = async (appointmentId: string, status: Attendance) =>
  changeAppointment(appointmentId, "attendance", { status }, "Ce rendez-vous a déjà été marqué, ou n'a pas encore commencé.");
