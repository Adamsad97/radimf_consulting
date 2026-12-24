/**
 * Déconnexion après inactivité des agents et de l'administrateur (accès aux dossiers de tous).
 * L'API refuse une session inactive ; le navigateur prévient avant (InactivityWatcher).
 */
export const INACTIVITY_LIMIT_IN_MILLISECONDS = 30 * 60 * 1000;

/** L'avertissement s'affiche 2 minutes avant la déconnexion. */
export const WARNING_DURATION_IN_MILLISECONDS = 2 * 60 * 1000;
