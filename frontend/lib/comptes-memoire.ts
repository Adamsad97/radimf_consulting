/** Comptes à jour dans un composant client : la page se redessine après chaque changement (blocage, réactivation…). */

import { useSyncExternalStore } from "react";
import { abonnerComptes, comptesDeDepart, listeComptes } from "@/lib/comptes";

export const useComptes = () => useSyncExternalStore(abonnerComptes, listeComptes, comptesDeDepart);
