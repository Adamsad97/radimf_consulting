"use server";

import { toActionResult, toBookingResult, type ActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";
import type { Appointment, Attendance, DaySlots, NewAppointment, SlotChoice, SlotSearch } from "@/lib/appointments";
import type { WeekDay } from "@/lib/availability";

/** Rendez-vous : l'API vérifie les droits, prévient les personnes et inscrit chaque action au journal. */
const NOT_FOUND_ERROR = "Ce rendez-vous n'est plus accessible : il a pu être confié à un autre agent.";

const changeAppointment = async (appointmentId: string, action: string, body: object, conflictError: string) =>
  toActionResult(await callApi("POST", `/appointments/${encodeURIComponent(appointmentId)}/${action}`, body), {
    403: "Votre compte n'a pas la permission de réaffecter un rendez-vous.", 404: NOT_FOUND_ERROR, 409: conflictError,
  }).error;

/** Créneaux proposés, seulement pour les jours où l'on peut réserver. */
export async function fetchSlots(search: SlotSearch, firstDay: string, lastDay: string) {
  const range = { firstDay, lastDay };
  const path = "ownAppointmentId" in search ? `/my-appointments/${encodeURIComponent(search.ownAppointmentId)}/available-slots?${new URLSearchParams(range)}`
    : `/${"agentId" in search ? "appointments/available-slots" : "public-available-slots"}?${new URLSearchParams({ ...search, ...range })}`;
  return toActionResult(await callApi<DaySlots[]>("GET", path));
}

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

export const scheduleAppointment = async (newAppointment: NewAppointment) =>
  toBookingResult(await callApi("POST", "/appointments", newAppointment), {
    403: "Votre compte n'a pas la permission de programmer un rendez-vous pour un collègue.",
    404: "Cette personne ou cette consultation n'est plus disponible.",
  });

export const moveAppointment = async (appointmentId: string, slot: SlotChoice) =>
  changeAppointment(appointmentId, "move", slot, "Ce créneau n'est plus libre, ou ce rendez-vous ne peut plus être modifié.");

export const reassignAppointment = async (appointmentId: string, agentId: string, slot: SlotChoice | null) =>
  changeAppointment(appointmentId, "reassign", { agentId, ...slot },
    "Cet agent n'est pas libre à ce moment-là : choisissez aussi un autre créneau.");

export const cancelAppointment = async (appointmentId: string, reason: string) =>
  changeAppointment(appointmentId, "cancel", { reason }, "Ce rendez-vous ne peut plus être annulé.");

export const recordAttendance = async (appointmentId: string, status: Attendance) =>
  changeAppointment(appointmentId, "attendance", { status }, "Ce rendez-vous a déjà été marqué, ou n'a pas encore commencé.");
