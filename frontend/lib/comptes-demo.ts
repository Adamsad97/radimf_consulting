import "server-only";

import type { Role } from "@/lib/session";
import { codePersonnelNormalise, estCodePersonnel, telephoneNormalise } from "@/lib/validation";

/**
 * Comptes de démonstration (développement uniquement).
 * TODO : supprimé avec le back-end ; l'API vérifie les identifiants (mots de passe hachés).
 */
const MOT_DE_PASSE_DEMO = "Radimf2026!";

/** Code de vérification de la double authentification (démonstration). TODO : code à usage unique généré et envoyé par l'API. */
const CODE_VERIFICATION_DEMO = "246810";

const comptes: { identifiants: string[]; id: string; role: Role; nom: string; email: string }[] = [
  { identifiants: ["aminata@exemple.fr", "0600000014"], id: "b-1", role: "beneficiaire", nom: "Aminata K.", email: "aminata@exemple.fr" },
  { identifiants: ["48271936D"], id: "agent-1", role: "agent", nom: "Aïcha D.", email: "aicha.d@radimf.exemple" },
  { identifiants: ["60418257V"], id: "admin-1", role: "admin", nom: "Administrateur", email: "admin@radimf.exemple" },
];

/** Code du personnel en majuscules ; numéro avec ou sans séparateurs, ou au format +33. */
const normaliser = (identifiant: string) => {
  if (estCodePersonnel(identifiant)) return codePersonnelNormalise(identifiant);
  const identifiantBrut = identifiant.trim().toLowerCase();
  return identifiantBrut.includes("@") ? identifiantBrut : telephoneNormalise(identifiantBrut);
};

export function verifierIdentifiants(identifiant: string, motDePasse: string) {
  if (process.env.NODE_ENV === "production") return null;
  const compte = comptes.find((compteDeLaListe) => compteDeLaListe.identifiants.includes(normaliser(identifiant)));
  return compte && motDePasse === MOT_DE_PASSE_DEMO ? compte : null;
}

export function verifierCode(code: string): boolean {
  return process.env.NODE_ENV !== "production" && code === CODE_VERIFICATION_DEMO;
}
