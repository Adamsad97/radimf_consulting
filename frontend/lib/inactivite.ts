/**
 * Déconnexion après inactivité des agents et de l'administrateur (accès aux dossiers de tous).
 * Le serveur refuse une session inactive (lib/session.ts) ; le navigateur prévient avant (VeilleInactivite).
 */
export const INACTIVITE_MAX_MS = 30 * 60 * 1000;

/** L'avertissement s'affiche 2 minutes avant la déconnexion. */
export const AVERTISSEMENT_MS = 2 * 60 * 1000;
