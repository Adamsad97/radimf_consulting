"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { emailMasque } from "@/lib/comptes";
import { verifierCode, verifierIdentifiants } from "@/lib/comptes-demo";
import { erreurIdentifiant } from "@/lib/validation";
import { DUREE_SESSION_MS, NOM_COOKIE, espaceDuRole, lireSession, optionsCookie, signerSession, type Role } from "@/lib/session";

/** `codeEnvoyeA` : adresse (masquée) qui a reçu le code de vérification ; le formulaire passe alors à l'étape du code. */
export type EtatConnexion = { erreur: string | null; identifiant: string; codeEnvoyeA?: string };

/** Porte d'entrée : les bénéficiaires d'un côté, le personnel (agents et administrateurs) de l'autre. */
export type Porte = "beneficiaire" | "personnel";

const rolesDeLaPorte: Record<Porte, Role[]> = {
  beneficiaire: ["beneficiaire"],
  personnel: ["agent", "admin"],
};

/** Mot de passe correct, code pas encore saisi : ce cookie n'ouvre aucun espace (seul NOM_COOKIE le fait). */
const NOM_COOKIE_VERIFICATION = "radimf_verification";
const DUREE_VERIFICATION_MS = 10 * 60 * 1000;
/** Réglage de la double authentification d'un compte (démonstration : un cookie par compte). TODO : enregistré par l'API sur le compte. */
const cookieDoubleAuthentification = (compteId: string) => `radimf_double_authentification_${compteId}`;

/**
 * État de la double authentification d'un compte (connexion, page Sécurité) : activée par défaut pour le personnel
 * (accès aux dossiers), désactivée pour les bénéficiaires ; chacun peut la changer.
 */
export async function doubleAuthentificationActive(compteId: string, role: Role): Promise<boolean> {
  const reglage = (await cookies()).get(cookieDoubleAuthentification(compteId))?.value;
  return reglage === undefined ? role !== "beneficiaire" : reglage === "1";
}

/** Adresse de retour acceptée seulement si elle est dans l'espace du compte (pas de redirection ouverte). */
function destination(role: Role, suite: string): string {
  const espace = espaceDuRole[role];
  return suite === espace || suite.startsWith(`${espace}/`) ? suite : espace;
}

async function ouvrirSession(compte: { id: string; role: Role; nom: string }, suite: string): Promise<never> {
  const expire = new Date(Date.now() + DUREE_SESSION_MS);
  const jeton = await signerSession({ id: compte.id, role: compte.role, nom: compte.nom, expiration: expire.getTime(), activite: Date.now() });
  (await cookies()).set(NOM_COOKIE, jeton, optionsCookie(expire));
  redirect(destination(compte.role, suite));
}

/**
 * Connexion : vérifie les identifiants. Si la double authentification est activée sur le compte (par défaut pour le personnel) :
 * un code est envoyé par e-mail et la session ne s'ouvre qu'après sa vérification (verifierCodeConnexion).
 */
export async function connecter(porte: Porte, _etat: EtatConnexion, formData: FormData): Promise<EtatConnexion> {
  const identifiant = String(formData.get("identifiant") ?? "").trim();
  const motDePasse = String(formData.get("motDePasse") ?? "");
  const suite = String(formData.get("suite") ?? "");

  if (!identifiant || !motDePasse) {
    return { erreur: "Renseignez votre identifiant et votre mot de passe.", identifiant };
  }
  // Contrôle de format (regex) refait côté serveur : celui du navigateur peut être contourné.
  const format = erreurIdentifiant(identifiant, porte === "beneficiaire");
  if (format) return { erreur: format, identifiant };

  // TODO : appeler l'API (limitation des tentatives, blocage temporaire, journal d'activité).
  const compte = verifierIdentifiants(identifiant, motDePasse);
  // Même message dans tous les cas : on ne révèle pas si le compte existe.
  if (!compte || !rolesDeLaPorte[porte].includes(compte.role)) {
    return { erreur: "Identifiant ou mot de passe incorrect.", identifiant };
  }

  if (!(await doubleAuthentificationActive(compte.id, compte.role))) return ouvrirSession(compte, suite);
  const magasin = await cookies();
  // TODO : l'API génère un code à usage unique (10 minutes, 5 essais au plus) et l'envoie par e-mail.
  const expire = new Date(Date.now() + DUREE_VERIFICATION_MS);
  magasin.set(NOM_COOKIE_VERIFICATION,
    await signerSession({ id: compte.id, role: compte.role, nom: compte.nom, expiration: expire.getTime(), activite: Date.now() }), optionsCookie(expire));
  return { erreur: null, identifiant, codeEnvoyeA: emailMasque(compte.email) };
}

/** Deuxième étape : le code reçu par e-mail ouvre la session. */
export async function verifierCodeConnexion(etat: EtatConnexion, formData: FormData): Promise<EtatConnexion> {
  const code = String(formData.get("code") ?? "").trim();
  const magasin = await cookies();
  const enAttente = await lireSession(magasin.get(NOM_COOKIE_VERIFICATION)?.value);
  if (!enAttente) return { ...etat, codeEnvoyeA: undefined, erreur: "Le délai de 10 minutes est dépassé : reconnectez-vous." };
  if (!/^\d{6}$/.test(code)) return { ...etat, erreur: "Saisissez le code à 6 chiffres reçu par e-mail." };
  if (!verifierCode(code)) return { ...etat, erreur: "Code incorrect. Vérifiez le dernier e-mail reçu." };
  magasin.delete(NOM_COOKIE_VERIFICATION);
  return ouvrirSession(enAttente, String(formData.get("suite") ?? ""));
}

/**
 * Chacun active ou désactive la double authentification de son compte.
 * TODO : l'API prend le compte de la session (pas un identifiant envoyé par la page), enregistre le réglage,
 * l'inscrit au journal et prévient la personne par e-mail.
 */
export async function changerDoubleAuthentification(compteId: string, active: boolean): Promise<void> {
  (await cookies()).set(cookieDoubleAuthentification(compteId), active ? "1" : "0", optionsCookie(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)));
}


/** Déconnexion : supprime la session et revient à l'accueil du site. */
export async function deconnecter(): Promise<void> {
  // TODO : prévenir l'API (invalidation de la session côté serveur).
  (await cookies()).delete(NOM_COOKIE);
  redirect("/");
}

/** Activité du personnel dans le navigateur : la session repart pour 30 minutes. Faux s'il n'y a pas de session. */
export async function prolongerSession(): Promise<boolean> {
  const magasin = await cookies();
  const session = await lireSession(magasin.get(NOM_COOKIE)?.value);
  if (!session) return false;
  magasin.set(NOM_COOKIE, await signerSession({ ...session, activite: Date.now() }), optionsCookie(new Date(session.expiration)));
  return true;
}

/** Déconnexion après inactivité : retour à la connexion du personnel, avec un message. */
export async function deconnecterInactif(): Promise<void> {
  (await cookies()).delete(NOM_COOKIE);
  redirect("/connexion-pro?inactif=1");
}
