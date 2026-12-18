import "server-only";

import { INACTIVITE_MAX_MS } from "@/lib/inactivite";

/**
 * Session de connexion : cookie httpOnly signé (HMAC SHA-256), lu par proxy.ts
 * et par les actions serveur. Il porte le rôle et une date d'expiration ; il ne
 * peut pas être modifié par le navigateur sans invalider la signature.
 *
 * TODO : avec le back-end, c'est l'API NestJS qui délivre et vérifie la session ;
 * ce fichier ne servira plus qu'à la lire.
 */

export type Role = "beneficiaire" | "agent" | "admin";

type Session = {
  id: string;
  role: Role;
  nom: string;
  /** Expiration, en millisecondes depuis 1970. */
  expiration: number;
  /** Dernière activité (millisecondes) : au-delà de INACTIVITE_MAX_MS, la session du personnel est refusée. */
  activite: number;
};

export const NOM_COOKIE = "radimf_session";

/** Durée d'une session : 8 heures (une journée de travail). */
export const DUREE_SESSION_MS = 8 * 60 * 60 * 1000;

/** Espace de chaque rôle (un compte n'a accès qu'au sien). */
export const espaceDuRole: Record<Role, string> = {
  beneficiaire: "/espace-beneficiaire",
  agent: "/espace-pro",
  admin: "/espace-admin",
};

function secret(): string {
  const valeur = process.env.SESSION_SECRET;
  if (valeur) return valeur;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET doit être défini en production.");
  return "radimf-secret-de-developpement-uniquement";
}

const encodeur = new TextEncoder();

function base64url(octets: Uint8Array): string {
  return Buffer.from(octets).toString("base64url");
}

async function signature(donnees: string): Promise<string> {
  const cle = await crypto.subtle.importKey("raw", encodeur.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", cle, encodeur.encode(donnees))));
}

/** Comparaison à temps constant (évite de deviner la signature caractère par caractère). */
function egales(premiereChaine: string, secondeChaine: string): boolean {
  if (premiereChaine.length !== secondeChaine.length) return false;
  let difference = 0;
  for (let position = 0; position < premiereChaine.length; position++) difference |= premiereChaine.charCodeAt(position) ^ secondeChaine.charCodeAt(position);
  return difference === 0;
}

export async function signerSession(session: Session): Promise<string> {
  const donnees = base64url(encodeur.encode(JSON.stringify(session)));
  return `${donnees}.${await signature(donnees)}`;
}

/** Session valide (signature correcte et non expirée), sinon null. */
export async function lireSession(valeur: string | undefined): Promise<Session | null> {
  if (!valeur) return null;
  const [donnees, signe] = valeur.split(".");
  if (!donnees || !signe || !egales(signe, await signature(donnees))) return null;
  try {
    const session = JSON.parse(Buffer.from(donnees, "base64url").toString("utf8")) as Session;
    const inactive = session.role !== "beneficiaire" && !(Date.now() - session.activite < INACTIVITE_MAX_MS);
    return session.expiration > Date.now() && !inactive ? session : null;
  } catch {
    return null;
  }
}

/** Options du cookie de session (recommandations Next.js). */
export function optionsCookie(expire: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expire,
  };
}
