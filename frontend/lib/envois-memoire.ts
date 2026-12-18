/** Hook client du suivi des e-mails (liste à jour après un renvoi ou une annulation). */

import { useSyncExternalStore } from "react";
import { abonnerEnvois, envoisDeDepart, listeEnvois } from "@/lib/envois";

export const useEnvois = () => useSyncExternalStore(abonnerEnvois, listeEnvois, envoisDeDepart);
