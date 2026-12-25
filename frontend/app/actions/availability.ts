"use server";

import { refresh } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { callApi, type ApiResult } from "@/lib/api-client";
import type { NewAbsence, NewBlockedSlot, WeekDay } from "@/lib/availability";

/** Disponibilités de l'agent connecté : les créneaux proposés en tiennent compte aussitôt. */
export const saveWorkWeek = async (days: WeekDay[]) =>
  toActionResult(await callApi("PUT", "/availability/week", { days })).error;

function finishChange(result: ApiResult<unknown>): string | null {
  refresh();
  return toActionResult(result, { 404: "Cet élément a déjà été retiré." }).error;
}

export const addAbsence = async (absence: NewAbsence) => finishChange(await callApi("POST", "/availability/absences", absence));
export const removeAbsence = async (id: string) => finishChange(await callApi("DELETE", `/availability/absences/${encodeURIComponent(id)}`));
export const blockSlot = async (blockedSlot: NewBlockedSlot) => finishChange(await callApi("POST", "/availability/blocked-slots", blockedSlot));
export const unblockSlot = async (id: string) => finishChange(await callApi("DELETE", `/availability/blocked-slots/${encodeURIComponent(id)}`));
