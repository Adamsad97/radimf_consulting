/**
 * Accès aux espaces pendant le développement.
 *
 * CONNEXION_OBLIGATOIRE_EN_DEVELOPPEMENT = false : les espaces (bénéficiaire, agent,
 * administrateur) s'ouvrent sans se connecter, pour avancer sur les écrans.
 * Mettre à true pour retrouver le fonctionnement réel.
 *
 * En production, la connexion est TOUJOURS obligatoire, quelle que soit cette valeur.
 */
const CONNEXION_OBLIGATOIRE_EN_DEVELOPPEMENT = false;

export const CONNEXION_OBLIGATOIRE =
  process.env.NODE_ENV === "production" ||
  CONNEXION_OBLIGATOIRE_EN_DEVELOPPEMENT;
