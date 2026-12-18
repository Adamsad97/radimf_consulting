/**
 * Contrôles de format partagés (navigateur et serveur).
 * Le serveur (et plus tard l'API) refait toujours le contrôle : celui du navigateur n'est qu'une aide.
 */

/** Adresse e-mail : partie locale, @, domaine avec au moins une extension de 2 lettres ou plus. */
const REGEX_EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

/**
 * Téléphone français : 0 suivi de 9 chiffres, ou +33 / 0033 suivi de 9 chiffres (sans le 0),
 * séparateurs facultatifs (espaces, points, tirets) entre les paires.
 */
const REGEX_TELEPHONE = /^(?:(?:\+|00)33[\s.-]?[1-9]|0[1-9])(?:[\s.-]?\d{2}){4}$/;

export const estEmail = (valeur: string) => REGEX_EMAIL.test(valeur.trim());
export const estTelephone = (valeur: string) => REGEX_TELEPHONE.test(valeur.trim());

/** Téléphone sans séparateurs, au format national (« 0612345678 »). */
export function telephoneNormalise(valeur: string): string {
  const chiffres = valeur.replace(/[\s.-]/g, "");
  return chiffres.replace(/^(?:\+|00)33/, "0");
}

/** Message d'erreur de l'identifiant de connexion, ou null s'il est au bon format. */
/**
 * Identifiant du personnel (agents, administrateurs) : code généré à la création du compte,
 * 8 chiffres suivis de la première lettre du nom de famille (ex. 48271936D). Minuscules et espaces acceptés à la saisie.
 */
const REGEX_CODE_PERSONNEL = /^\d{8}[A-Z]$/;
export const codePersonnelNormalise = (valeur: string) => valeur.replace(/\s/g, "").toUpperCase();
export const estCodePersonnel = (valeur: string) => REGEX_CODE_PERSONNEL.test(codePersonnelNormalise(valeur));

/** Bénéficiaire : e-mail ou téléphone. Personnel : code personnel uniquement. */
export function erreurIdentifiant(valeur: string, beneficiaire: boolean): string | null {
  const valeurNettoyee = valeur.trim();
  if (!valeurNettoyee) return null;
  if (!beneficiaire) {
    return estCodePersonnel(valeurNettoyee) ? null : "Saisissez votre identifiant : 8 chiffres suivis de la première lettre de votre nom (ex. : 12345678D).";
  }
  if (estEmail(valeurNettoyee) || estTelephone(valeurNettoyee)) return null;
  return "Saisissez une adresse e-mail (nom@exemple.fr) ou un numéro de téléphone (06 12 34 56 78).";
}

/** Nom ou prénom : lettres (accents compris), espaces, tirets, apostrophes, points (« Jean-Pierre », « N'Diaye », « B. »). */
const REGEX_NOM = /^\p{L}[\p{L}\p{M}' .’-]*$/u;

type ChampCoordonnee = "nom" | "prenoms" | "email" | "telephone";

const messagesFormat: Record<ChampCoordonnee, string> = {
  nom: "Le nom ne doit contenir que des lettres, espaces, tirets ou apostrophes.",
  prenoms: "Le prénom ne doit contenir que des lettres, espaces, tirets ou apostrophes.",
  email: "Adresse e-mail invalide (ex. : nom@exemple.fr).",
  telephone: "Numéro invalide (ex. : 06 12 34 56 78).",
};

const verifications: Record<ChampCoordonnee, (valeur: string) => boolean> = {
  nom: (valeur) => REGEX_NOM.test(valeur),
  prenoms: (valeur) => REGEX_NOM.test(valeur),
  email: estEmail,
  telephone: estTelephone,
};

/** Erreur de format d'un champ, ou null (un champ vide n'est pas une erreur de format). */
export function erreurFormat(champ: ChampCoordonnee, valeur: string): string | null {
  const valeurNettoyee = valeur.trim();
  return !valeurNettoyee || verifications[champ](valeurNettoyee) ? null : messagesFormat[champ];
}

/** Erreurs de format de toutes les coordonnées saisies (vide si tout est correct). */
export function erreursFormat(valeurs: Record<ChampCoordonnee, string>): Partial<Record<ChampCoordonnee, string>> {
  const erreurs: Partial<Record<ChampCoordonnee, string>> = {};
  for (const champ of Object.keys(verifications) as ChampCoordonnee[]) {
    const erreur = erreurFormat(champ, valeurs[champ] ?? "");
    if (erreur) erreurs[champ] = erreur;
  }
  return erreurs;
}

export const aDesErreurs = (erreurs: object) => Object.keys(erreurs).length > 0;
