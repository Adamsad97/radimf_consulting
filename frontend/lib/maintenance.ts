/**
 * Mode maintenance : activé par la variable d'environnement MAINTENANCE=1
 * (fichier .env.local, ou réglage de l'hébergeur), puis redémarrage du site.
 *
 * - Toute page affiche alors /maintenance (réponse 503 : les moteurs de recherche
 *   savent que la coupure est temporaire).
 * - L'administrateur connecté garde l'accès au site pour le vérifier avant de le rouvrir ;
 *   la page /connexion-pro reste donc ouverte.
 * - MAINTENANCE_RETOUR (facultatif) : retour prévu, affiché tel quel,
 *   par exemple « lundi 1er décembre vers 14 h ».
 *
 * TODO : avec le back-end, l'administrateur l'activera depuis Paramétrage.
 */

export const PAGE_MAINTENANCE = "/maintenance";

/** Pages qui restent accessibles pendant la maintenance. */
export const PAGES_OUVERTES = [PAGE_MAINTENANCE, "/connexion-pro"];

/** Délai indiqué aux robots avant de revenir (en secondes). */
export const REESSAYER_DANS = 3600;

export function maintenanceActive(): boolean {
  return process.env.MAINTENANCE === "1" || process.env.MAINTENANCE === "true";
}

export function retourPrevu(): string | null {
  return process.env.MAINTENANCE_RETOUR?.trim() || null;
}
