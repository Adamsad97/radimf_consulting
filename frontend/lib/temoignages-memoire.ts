/** Hook client des témoignages (liste à jour après chaque modification). */

import { useSyncExternalStore } from "react";
import { abonnerTemoignages, listeTemoignages, temoignagesDeDepart } from "@/lib/temoignages";

export const useTemoignages = () => useSyncExternalStore(abonnerTemoignages, listeTemoignages, temoignagesDeDepart);
