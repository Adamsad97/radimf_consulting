/** Hook client des annonces (liste à jour après chaque modification). */

import { useSyncExternalStore } from "react";
import { abonnerAnnonces, annoncesDeDepart, listeAnnonces } from "@/lib/annonces";

export const useAnnonces = () => useSyncExternalStore(abonnerAnnonces, listeAnnonces, annoncesDeDepart);
