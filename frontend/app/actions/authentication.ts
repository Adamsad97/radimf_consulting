"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getIdentifierError } from "@/lib/account-identifiers";
import { callApi, describeApiFailure } from "@/lib/api-client";
import { closeCurrentSession, fetchCurrentAccount, spacePaths, storeSessionCookie, type Account, type Audience, type Role } from "@/lib/session";

/** `maskedEmail` : adresse qui a reçu le code de vérification ; le formulaire passe alors à l'étape du code. */
export type SignInState = { error: string | null; identifier: string; maskedEmail?: string };

type SignedInResponse = { status: "signed-in"; account: Account };
type CodeRequiredResponse = { status: "code-required"; challengeToken: string; maskedEmail: string };

/** Mot de passe correct, code pas encore saisi : ce cookie n'ouvre aucun espace. */
const CHALLENGE_COOKIE_NAME = "radimf_sign_in_challenge";
const CHALLENGE_LIFETIME_IN_SECONDS = 10 * 60;
const EXPIRED_CHALLENGE_ERROR = "Le délai de 10 minutes est dépassé : reconnectez-vous.";

const storeChallenge = async (challengeToken: string) =>
  (await cookies()).set(CHALLENGE_COOKIE_NAME, challengeToken, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: CHALLENGE_LIFETIME_IN_SECONDS,
  });

/** Adresse de retour acceptée seulement si elle est dans l'espace du compte (pas de redirection ouverte). */
function getDestination(role: Role, returnPath: string): string {
  const spacePath = spacePaths[role];
  return returnPath === spacePath || returnPath.startsWith(`${spacePath}/`) ? returnPath : spacePath;
}

/** Connexion : l'API vérifie les identifiants, puis ouvre la session ou envoie un code par e-mail (verifySignInCode). */
export async function signIn(audience: Audience, _state: SignInState, formData: FormData): Promise<SignInState> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!identifier || !password) return { error: "Renseignez votre identifiant et votre mot de passe.", identifier };
  // Contrôle de format refait côté serveur : celui du navigateur peut être contourné.
  const identifierError = getIdentifierError(identifier, audience);
  if (identifierError) return { error: identifierError, identifier };

  const result = await callApi<SignedInResponse | CodeRequiredResponse>("POST", "/authentication/sign-in", { audience, identifier, password });
  if (!result.isSuccess) {
    // Même message dans tous les cas : on ne révèle pas si le compte existe.
    return { error: result.status === 401 ? "Identifiant ou mot de passe incorrect." : describeApiFailure(result), identifier };
  }
  if (result.data.status === "code-required") {
    await storeChallenge(result.data.challengeToken);
    return { error: null, identifier, maskedEmail: result.data.maskedEmail };
  }
  await storeSessionCookie(result.setCookies);
  redirect(getDestination(result.data.account.role, String(formData.get("returnPath") ?? "")));
}

/** Deuxième étape : le code reçu par e-mail ouvre la session. */
export async function verifySignInCode(state: SignInState, formData: FormData): Promise<SignInState> {
  const cookieStore = await cookies();
  const challengeToken = cookieStore.get(CHALLENGE_COOKIE_NAME)?.value;
  if (!challengeToken) return { ...state, maskedEmail: undefined, error: EXPIRED_CHALLENGE_ERROR };
  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{6}$/.test(code)) return { ...state, error: "Saisissez le code à 6 chiffres reçu par e-mail." };

  const result = await callApi<SignedInResponse>("POST", "/authentication/verify-code", { challengeToken, code });
  if (!result.isSuccess) {
    return { ...state, error: result.status === 401 ? "Code incorrect. Vérifiez le dernier e-mail reçu, ou demandez un nouveau code." : describeApiFailure(result) };
  }
  cookieStore.delete(CHALLENGE_COOKIE_NAME);
  await storeSessionCookie(result.setCookies);
  redirect(getDestination(result.data.account.role, String(formData.get("returnPath") ?? "")));
}

/** Nouveau code sans ressaisir le mot de passe ; le précédent n'est plus valable. Message d'erreur, ou null s'il est envoyé. */
export async function resendSignInCode(): Promise<string | null> {
  const challengeToken = (await cookies()).get(CHALLENGE_COOKIE_NAME)?.value;
  if (!challengeToken) return EXPIRED_CHALLENGE_ERROR;
  const result = await callApi<CodeRequiredResponse>("POST", "/authentication/resend-code", { challengeToken });
  if (!result.isSuccess) return result.status === 401 ? EXPIRED_CHALLENGE_ERROR : describeApiFailure(result);
  await storeChallenge(result.data.challengeToken);
  return null;
}

/** Déconnexion : ferme la session et revient à l'accueil du site. */
export async function signOut(): Promise<void> {
  await closeCurrentSession();
  redirect("/");
}

/** Déconnexion après inactivité : retour à la connexion du personnel, avec un message. */
export async function signOutAfterInactivity(): Promise<void> {
  await closeCurrentSession();
  redirect("/connexion-pro?inactif=1");
}

/** Activité du personnel dans le navigateur : la session repart pour 30 minutes. Faux si elle n'existe plus. */
export async function extendSession(): Promise<boolean> {
  const result = await fetchCurrentAccount();
  // API momentanément injoignable : la session n'est pas perdue pour autant.
  return result.isSuccess || result.status !== 401;
}
