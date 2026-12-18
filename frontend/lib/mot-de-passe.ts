/**
 * Règles du mot de passe (navigateur et serveur).
 * Le serveur, puis l'API, refont toujours le contrôle.
 */

export const reglesMotDePasse: { id: string; libelle: string; test: (motDePasse: string) => boolean }[] = [
  { id: "longueur", libelle: "8 caractères au moins", test: (motDePasse) => motDePasse.length >= 8 },
  { id: "majuscule", libelle: "une majuscule", test: (motDePasse) => /\p{Lu}/u.test(motDePasse) },
  { id: "minuscule", libelle: "une minuscule", test: (motDePasse) => /\p{Ll}/u.test(motDePasse) },
  { id: "chiffre", libelle: "un chiffre", test: (motDePasse) => /\d/.test(motDePasse) },
  // Caractère spécial : tout signe qui n'est ni une lettre, ni un chiffre, ni un espace (! ? @ # $ % & * - _ …).
  { id: "special", libelle: "un caractère spécial (! ? @ # …)", test: (motDePasse) => /[^\p{L}\p{N}\s]/u.test(motDePasse) },
];

/** Message d'erreur, ou null si le mot de passe et sa confirmation conviennent. */
export function erreurMotDePasse(motDePasse: string, confirmation: string): string | null {
  const manquantes = reglesMotDePasse.filter((regle) => !regle.test(motDePasse)).map((regle) => regle.libelle);
  if (manquantes.length > 0) return `Le mot de passe doit contenir ${manquantes.join(", ")}.`;
  if (motDePasse !== confirmation) return "Les deux mots de passe ne sont pas identiques.";
  return null;
}
