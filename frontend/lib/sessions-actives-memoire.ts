/** Hook client des appareils connectés (liste à jour après une déconnexion à distance). */

import { useSyncExternalStore } from "react";
import { abonnerSessionsActives, listeSessionsActives, sessionsActivesDeDepart } from "@/lib/sessions-actives";

export const useSessionsActives = () => useSyncExternalStore(abonnerSessionsActives, listeSessionsActives, sessionsActivesDeDepart);
