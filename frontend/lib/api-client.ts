import "server-only";

import { cookies, headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";

/**
 * Appels à l'API NestJS, toujours depuis le serveur du site : le navigateur ne connaît ni son adresse ni ses réponses.
 * L'API tourne sur la même machine : elle fait confiance à l'adresse IP du visiteur transmise ici.
 */
const API_URL = process.env.API_URL ?? "http://localhost:3001";
const TIMEOUT_IN_MILLISECONDS = 15_000;
/** Cookie de session de l'API : réservé à HTTPS (et localhost), illisible par les scripts de la page. */
export const SESSION_COOKIE_NAME = "__Host-sid";

/** Requête du visiteur ; proxy.ts passe la sienne, ailleurs Next.js la fournit. */
type VisitorRequest = { headers: Pick<Headers, "get">; cookies: { get(name: string): { value: string } | undefined } };

export type ApiFailure = { isSuccess: false; /** Code HTTP ; 0 si l'API ne répond pas. */ status: number };
export type ApiResult<Data> = { isSuccess: true; data: Data; setCookies: string[] } | ApiFailure;

export async function callApi<Data = undefined>(
  method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: object, visitorRequest?: VisitorRequest,
): Promise<ApiResult<Data>> {
  const visitor = visitorRequest ?? { headers: await headers(), cookies: await cookies() };
  const requestHeaders = new Headers(body && { "Content-Type": "application/json" });
  for (const name of ["User-Agent", "X-Forwarded-For"]) {
    const value = visitor.headers.get(name);
    if (value) requestHeaders.set(name, value);
  }
  const sessionToken = visitor.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (sessionToken) requestHeaders.set("Cookie", `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionToken)}`);

  try {
    const response = await fetch(new URL(path, API_URL), {
      method, headers: requestHeaders, body: body && JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_IN_MILLISECONDS),
    });
    if (!response.ok) return { isSuccess: false, status: response.status };
    const text = await response.text();
    return { isSuccess: true, data: (text ? JSON.parse(text) : undefined) as Data, setCookies: response.headers.getSetCookie() };
  } catch (error) {
    // Préchargement interrompu par Next.js : ce n'est pas une panne de l'API.
    unstable_rethrow(error);
    console.error(`API injoignable : ${method} ${path}`, error);
    return { isSuccess: false, status: 0 };
  }
}

/** Message affiché quand l'API refuse ou ne répond pas, sauf cas propre à l'écran. */
export function describeApiFailure({ status }: ApiFailure): string {
  if (status === 401) return "Votre session a expiré : reconnectez-vous.";
  if (status === 429) return "Trop d'essais. Réessayez dans quelques minutes.";
  return "Le service est momentanément indisponible. Réessayez dans quelques instants.";
}
