/**
 * Accès aux espaces pendant le développement.
 *
 * SIGN_IN_REQUIRED_IN_DEVELOPMENT = false : les espaces (bénéficiaire, agent, administrateur)
 * s'ouvrent sans se connecter, tant que tous leurs écrans ne sont pas branchés sur l'API.
 * Mettre à true pour retrouver le fonctionnement réel.
 *
 * En production, la connexion est TOUJOURS obligatoire, quelle que soit cette valeur.
 */
const SIGN_IN_REQUIRED_IN_DEVELOPMENT = false;

export const SIGN_IN_REQUIRED = process.env.NODE_ENV === "production" || SIGN_IN_REQUIRED_IN_DEVELOPMENT;
