"use client";

import { createContext, use } from "react";

/**
 * Vue de l'agenda : « agent » (espace agent, l'agent connecté est « Vous »)
 * ou « admin » (espace administrateur, intervention sur l'agenda d'un agent).
 */
export const VueAgenda = createContext<"agent" | "admin">("agent");

/** Vrai lorsque l'agenda est affiché dans l'espace administrateur. */
export function useVueAdmin(): boolean {
  return use(VueAgenda) === "admin";
}
