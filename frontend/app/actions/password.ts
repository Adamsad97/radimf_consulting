"use server";

import { redirect } from "next/navigation";
import { getIdentifierError } from "@/lib/account-identifiers";
import { checkAccountLink, type AccountLinkPurpose } from "@/lib/account-links";
import { callApi, describeApiFailure } from "@/lib/api-client";
import { getPasswordError } from "@/lib/password-rules";
import { spacePaths, storeSessionCookie, type Audience } from "@/lib/session";

export type ChoosePasswordState = { error: string | null };

/**
 * Choix du mot de passe depuis un lien :
 * - invitation : le compte est activé et la personne est connectée à son espace ;
 * - mot de passe oublié : retour à la page de connexion.
 */
export async function choosePassword(purpose: AccountLinkPurpose, _state: ChoosePasswordState, formData: FormData): Promise<ChoosePasswordState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const error = getPasswordError(password, String(formData.get("confirmation") ?? ""));
  if (error) return { error };

  // Lu avant l'enregistrement : le lien ne sert qu'une fois.
  const link = await checkAccountLink(purpose, token);
  if (!link.isSuccess) return { error: describeApiFailure(link) };
  if (link.data.status !== "valid") return { error: "Ce lien n'est plus valable. Demandez-en un nouveau." };
  const result = await callApi("POST", "/authentication/set-password", { token, purpose, password });
  if (!result.isSuccess) return { error: describeApiFailure(result) };

  const { role } = link.data.account;
  if (purpose === "password_reset") redirect(role === "beneficiary" ? "/connexion?reinitialise=1" : "/connexion-pro?reinitialise=1");
  await storeSessionCookie(result.setCookies);
  redirect(spacePaths[role]);
}

export type PasswordResetState = { error: string | null; isSent: boolean; identifier: string };

/** Mot de passe oublié : même réponse que le compte existe ou non (on ne révèle jamais si une personne est inscrite). */
export async function requestPasswordReset(audience: Audience, _state: PasswordResetState, formData: FormData): Promise<PasswordResetState> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  if (!identifier) return { error: "Renseignez votre identifiant.", isSent: false, identifier };
  const identifierError = getIdentifierError(identifier, audience);
  if (identifierError) return { error: identifierError, isSent: false, identifier };
  const result = await callApi("POST", "/authentication/forgot-password", { audience, identifier });
  return { error: result.isSuccess ? null : describeApiFailure(result), isSent: result.isSuccess, identifier };
}
