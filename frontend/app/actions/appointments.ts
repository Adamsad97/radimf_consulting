"use server";

import { toActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";
import type { AgentSlotSearch, DaySlots } from "@/lib/appointments";

/** Créneaux d'un agent, seulement pour les jours où l'on peut réserver. */
export const fetchAgentSlots = async (search: AgentSlotSearch, firstDay: string, lastDay: string) =>
  toActionResult(await callApi<DaySlots[]>("GET", `/appointments/available-slots?${new URLSearchParams({ ...search, firstDay, lastDay })}`));
