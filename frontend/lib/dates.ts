/** Outils de dates partagés (format AAAA-MM-JJ, semaines, jours). */

/** Date → « AAAA-MM-JJ » (heure locale). */
export function versDateIso(jour: Date): string {
  const mois = String(jour.getMonth() + 1).padStart(2, "0");
  const jourDuMois = String(jour.getDate()).padStart(2, "0");
  return `${jour.getFullYear()}-${mois}-${jourDuMois}`;
}

/** « AAAA-MM-JJ » → Date à minuit (heure locale). */
export function depuisDateIso(dateIso: string): Date {
  const [annee, mois, jour] = dateIso.split("-").map(Number);
  return new Date(annee, mois - 1, jour);
}

/** « 27 novembre 2026 ». */
export const formatDateLongue = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const formatHeure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
/** Maintenant, au format « AAAA-MM-JJTHH:MM » (à appeler dans un gestionnaire d'événement). */
export function maintenantIso(): string {
  const date = new Date();
  return `${versDateIso(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** « AAAA-MM-JJTHH:MM » → « 1 décembre 2026 à 10:32 » */
export const dateHeureLisible = (quand: string) => `${formatDateLongue.format(new Date(quand))} à ${formatHeure.format(new Date(quand))}`;

export function ajouterJours(jour: Date, nombre: number): Date {
  const resultat = new Date(jour);
  resultat.setDate(resultat.getDate() + nombre);
  return resultat;
}

/** Lundi de la semaine du jour donné. */
export function debutSemaine(jour: Date): Date {
  const lundi = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate());
  return ajouterJours(lundi, -((lundi.getDay() + 6) % 7));
}

/** « 9 h 30 » → nombre de minutes depuis minuit (pour trier). */
export function minutesDe(heure: string): number {
  const [, heures, minutes] = heure.match(/(\d+) h (\d+)/) ?? ["", "0", "0"];
  return Number(heures) * 60 + Number(minutes);
}

export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/**
 * Date en toutes lettres → texte triable « AAAA-MM-JJTHH:MM » : « 20 novembre 2026 à 11:00 »,
 * « 5 novembre 2026 », « 2 décembre 2026 à 9 h 00 ». Une date déjà au format ISO est rendue telle quelle.
 */
function horodatage(texte: string): string {
  const trouve = texte.match(/(\d{1,2}) (\p{L}+) (\d{4})(?: à (\d{1,2})(?::| h )(\d{2}))?/u);
  if (!trouve) return texte;
  const [, jour, mois, annee, heures = "0", minutes = "00"] = trouve;
  return `${annee}-${String(MOIS.indexOf(mois.toLowerCase()) + 1).padStart(2, "0")}-${jour.padStart(2, "0")}T${heures.padStart(2, "0")}:${minutes}`;
}

/** Sens d'une liste datée : du plus récent (par défaut) ou du plus ancien. */
export type OrdreTri = "recent" | "ancien";

/** Liste triée par date (tri stable : à date égale, l'ordre d'origine est gardé). */
export function trierParDate<T>(liste: T[], dateDe: (element: T) => string, ordre: OrdreTri = "recent"): T[] {
  const sens = ordre === "recent" ? -1 : 1;
  return [...liste].sort((premier, second) => sens * horodatage(dateDe(premier)).localeCompare(horodatage(dateDe(second))));
}
