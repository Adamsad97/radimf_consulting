import type { Audience } from "@/lib/session";
import { estEmail, estTelephone } from "@/lib/validation";

/**
 * Identifiant du personnel (agents, administrateurs) : code généré à la création du compte,
 * 8 chiffres suivis de la première lettre du nom de famille (ex. 48271936D). Minuscules et espaces acceptés à la saisie.
 */
const STAFF_CODE_PATTERN = /^\d{8}[A-Z]$/;
const isStaffCode = (value: string) => STAFF_CODE_PATTERN.test(value.replace(/\s/g, "").toUpperCase());

/** Erreur de format de l'identifiant de connexion, ou null. Bénéficiaire : e-mail ou téléphone ; personnel : code uniquement. */
export function getIdentifierError(identifier: string, audience: Audience): string | null {
  if (!identifier.trim()) return null;
  if (audience === "staff") {
    return isStaffCode(identifier) ? null : "Saisissez votre identifiant : 8 chiffres suivis de la première lettre de votre nom (ex. : 12345678D).";
  }
  return estEmail(identifier) || estTelephone(identifier)
    ? null
    : "Saisissez une adresse e-mail (nom@exemple.fr) ou un numéro de téléphone (06 12 34 56 78).";
}
