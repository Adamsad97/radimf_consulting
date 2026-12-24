/**
 * Fermetures exceptionnelles de l'agence (jours fériés, fermetures ponctuelles) :
 * définies par l'administrateur. Un jour fermé n'est proposé ni au public ni dans
 * les créneaux des agents.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { enDatesDemo } from "@/lib/dates-demo";

/** Dates AAAA-MM-JJ, bornes incluses. */
export type Fermeture = { id: string; du: string; au: string; motif: string };

const fermetures: Fermeture[] = enDatesDemo([
  { id: "f-1", du: "2026-12-04", au: "2026-12-04", motif: "Formation de toute l'équipe" },
  { id: "f-2", du: "2026-12-25", au: "2026-12-25", motif: "Travaux dans les locaux" },
  { id: "f-3", du: "2027-01-01", au: "2027-01-01", motif: "Séminaire d'équipe" },
]);

export function listeFermetures(): Fermeture[] {
  // TODO : récupérer les fermetures via l'API.
  return fermetures;
}

/** L'agence est-elle fermée ce jour-là (date AAAA-MM-JJ) ? */
export function estFerme(dateIso: string): boolean {
  return fermetures.some((fermeture) => fermeture.du <= dateIso && dateIso <= fermeture.au);
}

const versDateIsoDepuis = (annee: number, mois: number, jour: number) =>
  `${annee}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;

/** Dimanche de Pâques (algorithme de Meeus / Jones / Butcher). */
function paques(annee: number): Date {
  const positionCycleLunaire = annee % 19;
  const siecle = Math.floor(annee / 100);
  const anneeDansSiecle = annee % 100;
  const quartSiecle = Math.floor(siecle / 4);
  const resteSiecle = siecle % 4;
  const correctionProemptose = Math.floor((siecle + 8) / 25);
  const correctionMetemptose = Math.floor((siecle - correctionProemptose + 1) / 3);
  const epacte = (19 * positionCycleLunaire + siecle - quartSiecle - correctionMetemptose + 15) % 30;
  const quartAnneeDansSiecle = Math.floor(anneeDansSiecle / 4);
  const resteAnneeDansSiecle = anneeDansSiecle % 4;
  const ecartDimanche = (32 + 2 * resteSiecle + 2 * quartAnneeDansSiecle - epacte - resteAnneeDansSiecle) % 7;
  const correctionFinale = Math.floor((positionCycleLunaire + 11 * epacte + 22 * ecartDimanche) / 451);
  const mois = Math.floor((epacte + ecartDimanche - 7 * correctionFinale + 114) / 31);
  const jour = ((epacte + ecartDimanche - 7 * correctionFinale + 114) % 31) + 1;
  return new Date(annee, mois - 1, jour);
}

/** Les 11 jours fériés de France métropolitaine pour une année. */
export function joursFeries(annee: number): { date: string; motif: string }[] {
  const dimanchePaques = paques(annee);
  const decale = (jours: number) => {
    const jour = new Date(dimanchePaques);
    jour.setDate(jour.getDate() + jours);
    return versDateIsoDepuis(jour.getFullYear(), jour.getMonth() + 1, jour.getDate());
  };
  return [
    { date: versDateIsoDepuis(annee, 1, 1), motif: "Jour de l'an" },
    { date: decale(1), motif: "Lundi de Pâques" },
    { date: versDateIsoDepuis(annee, 5, 1), motif: "Fête du Travail" },
    { date: versDateIsoDepuis(annee, 5, 8), motif: "Victoire 1945" },
    { date: decale(39), motif: "Ascension" },
    { date: decale(50), motif: "Lundi de Pentecôte" },
    { date: versDateIsoDepuis(annee, 7, 14), motif: "Fête nationale" },
    { date: versDateIsoDepuis(annee, 8, 15), motif: "Assomption" },
    { date: versDateIsoDepuis(annee, 11, 1), motif: "Toussaint" },
    { date: versDateIsoDepuis(annee, 11, 11), motif: "Armistice 1918" },
    { date: versDateIsoDepuis(annee, 12, 25), motif: "Noël" },
  ];
}

let compteur = 0;
export function nouvelIdFermeture(): string {
  compteur += 1;
  return `fermeture-n${compteur}`;
}
