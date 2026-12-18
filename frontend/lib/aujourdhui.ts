/** Hook client : date du jour « AAAA-MM-JJ », connue seulement dans le navigateur (null pendant le rendu serveur). */

import { useSyncExternalStore } from "react";
import { versDateIso } from "@/lib/dates";

const sansAbonnement = () => () => {};
export const useAujourdhui = () => useSyncExternalStore(sansAbonnement, () => versDateIso(new Date()), () => null);
