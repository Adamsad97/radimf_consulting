/**
 * Horaires d'ouverture de l'agence : source unique, définie par l'administrateur.
 * Ils fixent les jours et heures proposés à la prise de rendez-vous, et le cadre
 * dans lequel chaque agent place ses disponibilités.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { estFerme } from "@/lib/fermetures";

export type Plage = { id: string; debut: string; fin: string }; // « HH:MM »
export type JourTravail = { jour: string; actif: boolean; plages: Plage[] };

/** Jours de la semaine, dans l'ordre de getDay() (0 = dimanche). */
export const NOMS_JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

/** « HH:MM » ↔ minutes depuis minuit. */
export function enMinutes(heure: string): number {
  const [heures, minutes] = heure.split(":").map(Number);
  return heures * 60 + minutes;
}

export function enHeure(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** « 09:30 » → « 9 h 30 ». */
export function heureLisible(heure: string): string {
  const [heures, minutes] = heure.split(":");
  return `${Number(heures)} h ${minutes}`;
}

const matin = (jour: string): Plage => ({ id: `${jour}-1`, debut: "09:00", fin: "12:00" });
const apresMidi = (jour: string): Plage => ({ id: `${jour}-2`, debut: "14:00", fin: "17:00" });

/** Du lundi au dimanche (provisoire : 9 h – 12 h et 14 h – 17 h en semaine). */
const horaires: JourTravail[] = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"].map((jour) => {
  const ouvre = jour !== "Samedi" && jour !== "Dimanche";
  return { jour, actif: ouvre, plages: ouvre ? [matin(jour), apresMidi(jour)] : [] };
});

export function horairesOuverture(): JourTravail[] {
  // TODO : récupérer les horaires d'ouverture via l'API.
  return horaires;
}

/** Vrai si l'agence ouvre ce jour de la semaine (« Samedi »…), selon les horaires de l'administrateur. */
export function agenceOuverteLe(nomJour: string): boolean {
  return horaires.some((jourTravail) => jourTravail.jour === nomJour && jourTravail.actif);
}

/** Plages d'ouverture d'une date, en minutes depuis minuit (vide si l'agence est fermée). */
export function plagesDuJour(date: Date): Array<[number, number]> {
  const jour = horaires.find((jourTravail) => jourTravail.jour === NOMS_JOURS[date.getDay()]);
  if (!jour?.actif) return [];
  // Fermeture exceptionnelle (jour férié, fermeture ponctuelle).
  const dateIso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  if (estFerme(dateIso)) return [];
  return jour.plages.map((plage) => [enMinutes(plage.debut), enMinutes(plage.fin)]);
}

/** Heure d'ouverture la plus tôt et de fermeture la plus tard de la semaine. */
export function amplitudeOuverture(): { debut: string; fin: string } {
  const plages = horaires.filter((jourTravail) => jourTravail.actif).flatMap((jourTravail) => jourTravail.plages);
  if (plages.length === 0) return { debut: "09:00", fin: "17:00" };
  return {
    debut: enHeure(Math.min(...plages.map((plage) => enMinutes(plage.debut)))),
    fin: enHeure(Math.max(...plages.map((plage) => enMinutes(plage.fin)))),
  };
}
