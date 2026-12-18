import { NextResponse, type NextRequest } from "next/server";
import { CONNEXION_OBLIGATOIRE } from "@/lib/acces";
import { PAGES_OUVERTES, PAGE_MAINTENANCE, REESSAYER_DANS, maintenanceActive } from "@/lib/maintenance";
import { NOM_COOKIE, espaceDuRole, lireSession, type Role } from "@/lib/session";

/**
 * Séparation stricte des espaces (vérification rapide, à partir du cookie de session) :
 * - sans session, un espace renvoie vers sa page de connexion ;
 * - un compte n'entre que dans l'espace de son rôle (un agent n'entre pas dans
 *   l'espace administrateur, et inversement) ;
 * - une personne déjà connectée qui ouvre une page de connexion va dans son espace.
 * En maintenance (lib/maintenance.ts), seul l'administrateur connecté voit le site.
 * L'API revérifie les droits à chaque requête (le proxy ne suffit pas à lui seul).
 */

const espaces: { prefixe: string; role: Role; connexion: string }[] = [
  { prefixe: "/espace-beneficiaire", role: "beneficiaire", connexion: "/connexion" },
  { prefixe: "/espace-pro", role: "agent", connexion: "/connexion-pro" },
  { prefixe: "/espace-admin", role: "admin", connexion: "/connexion-pro" },
];

/**
 * Page de maintenance avec le code 503 (indisponibilité temporaire) : un simple rewrite
 * garderait le code 200, et les moteurs de recherche prendraient cette page pour le site.
 */
async function pageMaintenance(request: NextRequest) {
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
  const session = await lireSession(request.cookies.get(NOM_COOKIE)?.value);

  if (maintenanceActive()) {
    if (session?.role !== "admin" && !PAGES_OUVERTES.includes(pathname)) {
      return pageMaintenance(request);
    }
  } else if (pathname === PAGE_MAINTENANCE && process.env.NODE_ENV === "production") {
    // Hors maintenance, la page n'a pas lieu d'être (en développement, elle reste visible pour la régler).
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (pathname === "/connexion" || pathname === "/connexion-pro") {
    return session ? NextResponse.redirect(new URL(espaceDuRole[session.role], request.url)) : NextResponse.next();
  }

  const espace = espaces.find((espaceDeLaListe) => pathname === espaceDeLaListe.prefixe || pathname.startsWith(`${espaceDeLaListe.prefixe}/`));
  if (!espace) return NextResponse.next();

  if (!session) {
    // Développement : connexion facultative (voir lib/acces.ts). Jamais en production.
    if (!CONNEXION_OBLIGATOIRE) return NextResponse.next();
    const connexion = new URL(espace.connexion, request.url);
    connexion.searchParams.set("suite", pathname);
    return NextResponse.redirect(connexion);
  }
  if (session.role !== espace.role) {
    // Mauvais espace : retour dans le sien, sans révéler l'autre.
    return NextResponse.redirect(new URL(espaceDuRole[session.role], request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Toutes les pages (la maintenance les concerne toutes), sauf les fichiers du site :
  // la page de maintenance a besoin de ses styles et de sa police.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};
