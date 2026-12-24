import type { PersonName } from "@/lib/person";

/**
 * Prénom et nom tapés dans une recherche, transmis à la page de création d'une fiche
 * en mémoire (navigation sans rechargement) : jamais dans l'adresse (historique, journaux du serveur).
 */
let pendingPrefill: PersonName | null = null;

export const rememberPrefill = (name: PersonName) => { pendingPrefill = name; };
export const readPrefill = () => pendingPrefill;
/** Après usage : une prochaine création repart d'un formulaire vide. */
export const forgetPrefill = () => { pendingPrefill = null; };
