"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { lireJeton, type TypeJeton } from "@/lib/jetons-demo";
import { erreurMotDePasse } from "@/lib/mot-de-passe";
import { DUREE_SESSION_MS, NOM_COOKIE, espaceDuRole, optionsCookie, signerSession } from "@/lib/session";
import { erreurIdentifiant } from "@/lib/validation";

export type EtatMotDePasse = { erreur: string | null };

/**
 * Choix du mot de passe depuis un lien :
 * - invitation : le compte est activé et la personne est connectée à son espace ;
 * - réinitialisation : retour à la page de connexion.
 */
export async function definirMotDePasse(type: TypeJeton, _etat: EtatMotDePasse, formData: FormData): Promise<EtatMotDePasse> {
  const jeton = String(formData.get("jeton") ?? "");
  const motDePasse = String(formData.get("motDePasse") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  // Le lien est revérifié au moment de l'envoi (il a pu expirer entre-temps).
  const compte = lireJeton(type, jeton);
  if (!compte || compte === "expire") return { erreur: "Ce lien n'est plus valable. Demandez-en un nouveau." };
  const erreur = erreurMotDePasse(motDePasse, confirmation);
  if (erreur) return { erreur };

  // TODO : l'API enregistre le mot de passe (haché) et invalide le lien (usage unique).
  if (type === "reinitialisation") {
    redirect(compte.role === "beneficiaire" ? "/connexion?reinitialise=1" : "/connexion-pro?reinitialise=1");
  }
  const expire = new Date(Date.now() + DUREE_SESSION_MS);
  (await cookies()).set(NOM_COOKIE, await signerSession({ ...compte, expiration: expire.getTime(), activite: Date.now() }), optionsCookie(expire));
  redirect(espaceDuRole[compte.role]);
}

export type EtatDemande = { erreur: string | null; envoye: boolean; identifiant: string };

/**
 * Mot de passe oublié : même réponse que le compte existe ou non
 * (on ne révèle jamais si une adresse ou un numéro est inscrit).
 */
export async function demanderReinitialisation(personnel: boolean, _etat: EtatDemande, formData: FormData): Promise<EtatDemande> {
  const identifiant = String(formData.get("identifiant") ?? "").trim();
  if (!identifiant) return { erreur: "Renseignez votre identifiant.", envoye: false, identifiant };
  const format = erreurIdentifiant(identifiant, !personnel);
  if (format) return { erreur: format, envoye: false, identifiant };
  // TODO : l'API envoie un lien à usage unique par e-mail si le compte existe, et limite les demandes.
  return { erreur: null, envoye: true, identifiant };
}
