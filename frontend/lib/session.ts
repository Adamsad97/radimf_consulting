import "server-only";

import { cookies } from "next/headers";
import { callApi, SESSION_COOKIE_NAME, type ApiResult, type VisitorRequest } from "@/lib/api-client";
import type { AgentPermission } from "@/lib/staff-accounts";

/** Session de connexion : délivrée et vérifiée par l'API ; le site ne fait que garder son cookie. */
export type Role = "beneficiary" | "agent" | "administrator";
/** Porte d'entrée : les bénéficiaires d'un côté, le personnel (agents et administrateurs) de l'autre. */
export type Audience = "beneficiary" | "staff";
export type Account = { id: string; role: Role; firstName: string; lastName: string };
/** `agentPermissions` : vide pour un bénéficiaire ou un administrateur. */
type CurrentAccount = Account & { twoFactorEnabled: boolean; agentPermissions: AgentPermission[] };

/** Espace de chaque rôle (un compte n'a accès qu'au sien). */
export const spacePaths: Record<Role, string> = {
  beneficiary: "/espace-beneficiaire",
  agent: "/espace-pro",
  administrator: "/espace-admin",
};

/** Compte connecté, relu à chaque fois : une suspension ou une déconnexion à distance prend effet aussitôt. */
export async function fetchCurrentAccount(visitorRequest?: VisitorRequest): Promise<ApiResult<CurrentAccount>> {
  const visitorCookies = visitorRequest?.cookies ?? (await cookies());
  if (!visitorCookies.get(SESSION_COOKIE_NAME)) return { isSuccess: false, status: 401 };
  return callApi("GET", "/authentication/me", undefined, { visitorRequest });
}

/** Recommandations de Next.js ; « secure » est exigé par le préfixe « __Host- » (localhost est accepté en HTTP). */
const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;

/** Garde dans le navigateur la session que l'API vient d'ouvrir (action serveur uniquement). */
export async function storeSessionCookie(setCookies: string[]): Promise<void> {
  const sessionCookie = setCookies.find((setCookie) => setCookie.startsWith(`${SESSION_COOKIE_NAME}=`));
  const [, token, maxAge] = sessionCookie?.match(/^[^=]+=([^;]+);.*Max-Age=(\d+)/) ?? [];
  if (!token) throw new Error("L'API n'a pas renvoyé de cookie de session.");
  (await cookies()).set(SESSION_COOKIE_NAME, decodeURIComponent(token), { ...cookieOptions, maxAge: Number(maxAge) });
}

/** Ferme la session dans l'API et dans le navigateur (même si l'API ne répond pas). */
export async function closeCurrentSession(): Promise<void> {
  await callApi("POST", "/authentication/sign-out");
  (await cookies()).set(SESSION_COOKIE_NAME, "", { ...cookieOptions, maxAge: 0 });
}
