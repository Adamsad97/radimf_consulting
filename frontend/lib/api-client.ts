import "server-only";

import { cookies, headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";

/**
 * Appels à l'API NestJS, toujours depuis le serveur du site : le navigateur ne connaît ni son adresse ni ses réponses.
 * L'API tourne sur la même machine : elle fait confiance à l'adresse IP du visiteur transmise ici.
 */
const API_URL = process.env.API_URL ?? "http://localhost:3001";
const TIMEOUT_IN_MILLISECONDS = 15_000;
/** Envoi d'un document : jusqu'à 50 Mo. */
const UPLOAD_TIMEOUT_IN_MILLISECONDS = 60_000;
/** Cookie de session de l'API : réservé à HTTPS (et localhost), illisible par les scripts de la page. */
export const SESSION_COOKIE_NAME = "__Host-sid";

/** Requête du visiteur ; proxy.ts passe la sienne, ailleurs Next.js la fournit. */
export type VisitorRequest = { headers: Pick<Headers, "get">; cookies: { get(name: string): { value: string } | undefined } };

export type ApiFailure = { isSuccess: false; /** Code HTTP ; 0 si l'API ne répond pas. */ status: number };
export type ApiResult<Data> = { isSuccess: true; data: Data; setCookies: string[] } | ApiFailure;

type ApiCallOptions = {
  visitorRequest?: VisitorRequest;
  /** Accès donné par le code d'un lien d'envoi sécurisé, sans compte. */
  uploadAccessToken?: string;
};
type Method = "GET" | "POST" | "PUT" | "DELETE";

/** Réponse de l'API au nom du visiteur, ou null si elle est injoignable. Un formulaire (`FormData`) transporte un fichier. */
async function requestApi(method: Method, path: string, body?: object, { visitorRequest, uploadAccessToken }: ApiCallOptions = {}): Promise<Response | null> {
  const visitor = visitorRequest ?? { headers: await headers(), cookies: await cookies() };
  const isForm = body instanceof FormData;
  const requestHeaders = new Headers(body && !isForm ? { "Content-Type": "application/json" } : undefined);
  for (const name of ["User-Agent", "X-Forwarded-For"]) {
    const value = visitor.headers.get(name);
    if (value) requestHeaders.set(name, value);
  }
  const sessionToken = visitor.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (uploadAccessToken) requestHeaders.set("X-Upload-Access", uploadAccessToken);
  if (sessionToken) requestHeaders.set("Cookie", `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionToken)}`);

  // Le délai porte sur le début de la réponse : un long téléchargement n'est pas interrompu.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), isForm ? UPLOAD_TIMEOUT_IN_MILLISECONDS : TIMEOUT_IN_MILLISECONDS);
  try {
    return await fetch(new URL(path, API_URL), {
      method, headers: requestHeaders, body: isForm ? body : body && JSON.stringify(body), cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    // Préchargement interrompu par Next.js : ce n'est pas une panne de l'API.
    unstable_rethrow(error);
    const isInterruptedByNext = error instanceof Error && error.name === "AbortError" && !controller.signal.aborted;
    if (!isInterruptedByNext) console.error(`API injoignable : ${method} ${path}`, error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function callApi<Data = undefined>(method: Method, path: string, body?: object, options?: ApiCallOptions): Promise<ApiResult<Data>> {
  const response = await requestApi(method, path, body, options);
  if (!response?.ok) return { isSuccess: false, status: response?.status ?? 0 };
  const text = await response.text();
  return { isSuccess: true, data: (text ? JSON.parse(text) : undefined) as Data, setCookies: response.headers.getSetCookie() };
}

/** Fichier privé, transmis tel quel au navigateur sans être gardé en mémoire ni en cache. */
export async function openApiDocument(path: string): Promise<Response> {
  const response = await requestApi("GET", path);
  if (!response?.ok) return new Response("Ce document n'est pas accessible.", { status: response?.status ?? 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const documentHeaders = new Headers({ "Cache-Control": "private, no-store" });
  for (const name of ["Content-Type", "Content-Length", "Content-Disposition"]) {
    const value = response.headers.get(name);
    if (value) documentHeaders.set(name, value);
  }
  return new Response(response.body, { headers: documentHeaders });
}

/** Message affiché quand l'API refuse ou ne répond pas, sauf cas propre à l'écran. */
export function describeApiFailure({ status }: ApiFailure): string {
  if (status === 401) return "Votre session a expiré : reconnectez-vous.";
  if (status === 429) return "Trop d'essais. Réessayez dans quelques minutes.";
  return "Le service est momentanément indisponible. Réessayez dans quelques instants.";
}
