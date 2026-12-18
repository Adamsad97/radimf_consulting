import "server-only";

import type { Role } from "@/lib/session";

/**
 * Liens d'invitation et de réinitialisation (démonstration).
 * TODO : remplacé par l'API (jeton aléatoire à usage unique, durée limitée, stocké haché).
 */
export type TypeJeton = "invitation" | "reinitialisation";

type CompteDuJeton = { id: string; role: Role; nom: string };

/** Durées de validité affichées aux personnes. */
export const VALIDITE = { invitation: "7 jours", reinitialisation: "1 heure" };

const jetons: Record<string, { type: TypeJeton; expire: boolean; compte: CompteDuJeton }> = {
  "INVIT-DEMO": { type: "invitation", expire: false, compte: { id: "b-3", role: "beneficiaire", nom: "Marie L." } },
  "INVIT-AGENT": { type: "invitation", expire: false, compte: { id: "agent-n1", role: "agent", nom: "Nadia B." } },
  "INVIT-EXPIRE": { type: "invitation", expire: true, compte: { id: "b-2", role: "beneficiaire", nom: "Ibrahim D." } },
  "REINIT-DEMO": { type: "reinitialisation", expire: false, compte: { id: "b-1", role: "beneficiaire", nom: "Aminata K." } },
  "REINIT-EXPIRE": { type: "reinitialisation", expire: true, compte: { id: "b-1", role: "beneficiaire", nom: "Aminata K." } },
};

/** Compte associé à un lien valide, « expire » si le lien a expiré, null s'il est inconnu. */
export function lireJeton(type: TypeJeton, jeton: string | undefined): CompteDuJeton | "expire" | null {
  if (process.env.NODE_ENV === "production" || !jeton) return null;
  const trouve = jetons[jeton];
  if (!trouve || trouve.type !== type) return null;
  return trouve.expire ? "expire" : trouve.compte;
}
