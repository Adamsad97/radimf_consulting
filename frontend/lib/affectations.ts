/**
 * Affectation des bénéficiaires aux agents (vue administrateur).
 * Fonctions utilisables côté serveur et côté client.
 * L'état modifiable (en mémoire) est dans lib/affectations-memoire.ts.
 */

import { listeBeneficiaires } from "@/lib/beneficiaires";
import { listeComptes, nomCompte, type Compte } from "@/lib/comptes";

/** Identifiant de l'agent référent, ou null si le bénéficiaire n'est pas encore affecté. */
export type Affectations = Record<string, string | null>;

/** Groupe « bénéficiaires sans agent » (utilisé aussi dans l'adresse de la page). */
export const NON_AFFECTES = "non-affectes";

/** Comptes agents (les administrateurs ne suivent pas de bénéficiaires). */
export function agentsAffectables(): Compte[] {
  return listeComptes().filter((compte) => compte.role === "agent");
}

/** Un groupe existe : un compte agent, ou les non affectés. */
export function groupeExiste(groupe: string): boolean {
  return groupe === NON_AFFECTES || agentsAffectables().some((agent) => agent.id === groupe);
}

export function nomAgentAffecte(agentId: string | null): string {
  if (!agentId || agentId === NON_AFFECTES) return "Non affecté";
  const compte = listeComptes().find((compteDeLaListe) => compteDeLaListe.id === agentId);
  return compte ? nomCompte(compte) : "—";
}

/** Répartition fictive : quelques bénéficiaires chez un agent désactivé ou sans agent. */
export function affectationsInitiales(): Affectations {
  const affectations: Affectations = {};
  listeBeneficiaires().forEach((beneficiaire, index) => {
    if (index < 3) affectations[beneficiaire.id] = "agent-1";
    else if (["bf-12", "bf-37", "bf-62"].includes(beneficiaire.id)) affectations[beneficiaire.id] = "agent-5";
    else if (index % 25 === 0) affectations[beneficiaire.id] = "agent-4";
    else if (index % 10 === 9) affectations[beneficiaire.id] = null;
    else if (index % 10 < 4) affectations[beneficiaire.id] = "agent-1";
    else if (index % 10 < 7) affectations[beneficiaire.id] = "agent-2";
    else affectations[beneficiaire.id] = "agent-3";
  });
  return affectations;
}

/** Nombre de bénéficiaires par groupe. */
export function compterParAgent(affectations: Affectations): Record<string, number> {
  const compte: Record<string, number> = {};
  for (const agentId of Object.values(affectations)) {
    const cle = agentId ?? NON_AFFECTES;
    compte[cle] = (compte[cle] ?? 0) + 1;
  }
  return compte;
}
