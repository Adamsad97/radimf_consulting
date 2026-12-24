import { NextResponse, type NextRequest } from "next/server";
import { PAGES_OUVERTES, PAGE_MAINTENANCE, REESSAYER_DANS, maintenanceActive } from "@/lib/maintenance";
import { fetchCurrentAccount, spacePaths, type Role } from "@/lib/session";
import { SIGN_IN_REQUIRED } from "@/lib/sign-in-requirement";

/**
 * Séparation stricte des espaces (session relue par l'API) :
 * - sans session, un espace renvoie vers sa page de connexion ;
 * - un compte n'entre que dans l'espace de son rôle (un agent n'entre pas dans
 *   l'espace administrateur, et inversement) ;
 * - une personne déjà connectée qui ouvre une page de connexion va dans son espace.
 * En maintenance (lib/maintenance.ts), seul l'administrateur connecté voit le site.
 * L'API revérifie les droits à chaque requête (le proxy ne suffit pas à lui seul).
 */

const signInPaths: Record<Role, string> = { beneficiary: "/connexion", agent: "/connexion-pro", administrator: "/connexion-pro" };
const spaces = Object.entries(spacePaths) as [Role, string][];

/**
 * Page de maintenance avec le code 503 (indisponibilité temporaire) : un simple rewrite
 * garderait le code 200, et les moteurs de recherche prendraient cette page pour le site.
 */
async function createMaintenanceResponse(request: NextRequest) {
  const url = new URL(PAGE_MAINTENANCE, request.nextUrl.origin);
  try {
    const page = await fetch(url, { cache: "no-store" });
    return new NextResponse(page.body, {
      status: 503,
      headers: {
        "Content-Type": page.headers.get("Content-Type") ?? "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": String(REESSAYER_DANS),
      },
    });
  } catch {
    // Secours : la page s'affiche quand même (code 200).
    return NextResponse.rewrite(url);
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const space = spaces.find(([, spacePath]) => pathname === spacePath || pathname.startsWith(`${spacePath}/`));
  const isSignInPage = Object.values(signInPaths).includes(pathname);
  const isMaintenance = maintenanceActive();
  // Le compte n'est demandé à l'API que s'il change la réponse : les pages publiques ne l'attendent pas.
  const account = space || isSignInPage || isMaintenance ? await fetchCurrentAccount(request) : null;
  const role = account?.isSuccess ? account.data.role : null;

  if (isMaintenance) {
    if (role !== "administrator" && !PAGES_OUVERTES.includes(pathname)) return createMaintenanceResponse(request);
  } else if (pathname === PAGE_MAINTENANCE && process.env.NODE_ENV === "production") {
    // Hors maintenance, la page n'a pas lieu d'être (en développement, elle reste visible pour la régler).
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (isSignInPage && role) return NextResponse.redirect(new URL(spacePaths[role], request.url));
  if (!space) return NextResponse.next();

  const [spaceRole] = space;
  if (!role) {
    // Développement : connexion facultative (voir lib/sign-in-requirement.ts). Jamais en production.
    if (!SIGN_IN_REQUIRED) return NextResponse.next();
    const signInUrl = new URL(signInPaths[spaceRole], request.url);
    signInUrl.searchParams.set("suite", pathname);
    return NextResponse.redirect(signInUrl);
  }
  // Mauvais espace : retour dans le sien, sans révéler l'autre.
  return role === spaceRole ? NextResponse.next() : NextResponse.redirect(new URL(spacePaths[role], request.url));
}

export const config = {
  // Toutes les pages (la maintenance les concerne toutes), sauf les fichiers du site :
  // la page de maintenance a besoin de ses styles et de sa police.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};
