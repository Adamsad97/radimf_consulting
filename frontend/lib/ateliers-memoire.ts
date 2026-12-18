/** Hook client des sessions d'atelier (liste à jour après chaque inscription ou modification). */

import { useSyncExternalStore } from "react";
import { abonnerSessions, listeSessions, sessionsDeDepart } from "@/lib/ateliers";

export const useSessions = () => useSyncExternalStore(abonnerSessions, listeSessions, sessionsDeDepart);
