/**
 * Données de démonstration toujours d'actualité : leurs dates, écrites autour du 2 décembre 2026, suivent le jour
 * du démarrage du site (JOUR_DEMO, next.config.ts : le même pour le serveur et le navigateur).
 * Décalage par semaines entières (un jeudi reste un jeudi) : le passé reste passé, l'à-venir reste à venir.
 * À supprimer avec les données fictives, une fois le back-end branché.
 */

import { ajouterJours, depuisDateIso, MOIS, versDateIso } from "@/lib/dates";

const REFERENCE = depuisDateIso("2026-12-02");
const JOUR_DEMO = depuisDateIso(process.env.JOUR_DEMO ?? versDateIso(new Date()));
const joursEcoules = Math.round((JOUR_DEMO.getTime() - REFERENCE.getTime()) / 86_400_000);
const DECALAGE_PASSE = Math.floor((joursEcoules - 1) / 7) * 7;
const DECALAGE_A_VENIR = (Math.floor(joursEcoules / 7) + 1) * 7;

const DATES = new RegExp(`(\\d{4}-\\d{2}-\\d{2})|(\\d{1,2})(?:er)? (${MOIS.join("|")})(?!\\p{L})(?: (\\d{4}))?`, "gu");

/** Décale les dates d'un texte : « 2026-12-10 », « 10 décembre 2026 », « jeudi 10 décembre ». */
export const dateDemo = (texte: string, dernierJourPasse = "2026-12-01"): string =>
  texte.replace(DATES, (_, iso?: string, jour?: string, mois = "", annee?: string) => {
    const numeroMois = MOIS.indexOf(mois);
    // Sans année écrite : de septembre à décembre 2026, sinon 2027.
    const origine = iso ? depuisDateIso(iso) : new Date(Number(annee ?? (numeroMois >= 8 ? 2026 : 2027)), numeroMois, Number(jour));
    const date = ajouterJours(origine, versDateIso(origine) <= dernierJourPasse ? DECALAGE_PASSE : DECALAGE_A_VENIR);
    if (iso) return versDateIso(date);
    const jourEtMois = `${date.getDate()}${!annee && date.getDate() === 1 ? "er" : ""} ${MOIS[date.getMonth()]}`;
    return annee ? `${jourEtMois} ${date.getFullYear()}` : jourEtMois;
  });

/** Décale toutes les dates d'un jeu de données. `dernierJourPasse` : dernière date à garder dans le passé. */
export function enDatesDemo<Donnees>(donnees: Donnees, dernierJourPasse?: string): Donnees {
  return JSON.parse(JSON.stringify(donnees), (_, valeur) => (typeof valeur === "string" ? dateDemo(valeur, dernierJourPasse) : valeur));
}
