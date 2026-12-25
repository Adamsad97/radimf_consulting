"use server";

import { refresh } from "next/cache";
import { toActionResult, toBookingResult } from "@/lib/action-result";
import { callApi, type ApiResult } from "@/lib/api-client";
import type { OnlineBooking, SlotChoice } from "@/lib/appointments";
import type { ContactDetails } from "@/lib/person";

/** Rendez-vous pris en ligne : un créneau libre est confirmé tout de suite, et la confirmation part par e-mail. */
const bookingErrors = {
  404: "Cette consultation n'est plus proposée en ligne.",
  429: "Trop de demandes depuis votre connexion. Réessayez dans quelques minutes, ou appelez l'agence.",
};

/** Sans compte, ou sans être connecté. */
export const bookAsVisitor = async (booking: OnlineBooking, contactDetails: ContactDetails) =>
  toBookingResult(await callApi("POST", "/public-appointments", { ...contactDetails, ...booking }), bookingErrors);

export const bookForMyself = async (booking: OnlineBooking) =>
  toBookingResult(await callApi("POST", "/my-appointments", booking), bookingErrors);

/** Relit la liste, y compris après un refus : elle n'était peut-être plus à jour. */
function finishChange(result: ApiResult<unknown>, conflictError: string): string | null {
  refresh();
  return toActionResult(result, { 404: "Ce rendez-vous n'existe plus.", 409: conflictError }).error;
}

export const moveMyAppointment = async (appointmentId: string, slot: SlotChoice) =>
  finishChange(await callApi("POST", `/my-appointments/${encodeURIComponent(appointmentId)}/move`, slot),
    "Déplacement impossible : ce créneau vient d'être pris, ou ce rendez-vous ne peut plus être modifié en ligne.");

export const cancelMyAppointment = async (appointmentId: string, reason: string) =>
  finishChange(await callApi("POST", `/my-appointments/${encodeURIComponent(appointmentId)}/cancel`, { reason }),
    "Ce rendez-vous ne peut plus être annulé en ligne.");
