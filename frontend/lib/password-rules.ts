/** Règles du mot de passe (navigateur et serveur). L'API refait toujours le contrôle. */
export const passwordRules: { id: string; label: string; test: (password: string) => boolean }[] = [
  { id: "length", label: "8 caractères au moins", test: (password) => password.length >= 8 },
  { id: "uppercase", label: "une majuscule", test: (password) => /\p{Lu}/u.test(password) },
  { id: "lowercase", label: "une minuscule", test: (password) => /\p{Ll}/u.test(password) },
  { id: "digit", label: "un chiffre", test: (password) => /\d/.test(password) },
  // Caractère spécial : tout signe qui n'est ni une lettre, ni un chiffre, ni un espace (! ? @ # $ % & * - _ …).
  { id: "special-character", label: "un caractère spécial (! ? @ # …)", test: (password) => /[^\p{L}\p{N}\s]/u.test(password) },
];

/** Message d'erreur, ou null si le mot de passe et sa confirmation conviennent. */
export function getPasswordError(password: string, confirmation: string): string | null {
  const missingRules = passwordRules.filter((rule) => !rule.test(password)).map((rule) => rule.label);
  if (missingRules.length > 0) return `Le mot de passe doit contenir ${missingRules.join(", ")}.`;
  if (password !== confirmation) return "Les deux mots de passe ne sont pas identiques.";
  return null;
}
