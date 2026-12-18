/**
 * Données de la prise de rendez-vous.
 * Données fictives tant que le back-end n'est pas branché :
 * consultations issues des prestations (lib/prestations.ts), jours et heures issus des
 * horaires d'ouverture (lib/horaires.ts).
 */

import { lireDelais } from "@/lib/delais";
import { plagesDuJour } from "@/lib/horaires";
import { libelleDuree, libellePrix, listePrestations } from "@/lib/prestations";

export type Consultation = {
  id: string;
  title: string;
  duration: number; // en minutes
  durationLabel: string;
  price: string;
  text: string;
};

/** Consultation d'un rendez-vous (la première par défaut). */
export const consultationDuRdv = (rdv: { consultationId: string }) =>
  consultations.find((consultation) => consultation.id === rdv.consultationId) ?? consultations[0];

/** Consultations réservables en ligne : tirées des prestations définies par l'administrateur. */
export const consultations: Consultation[] = listePrestations()
  .filter((prestation) => prestation.reservable)
  .map((prestation) => ({
    id: prestation.id,
    title: prestation.titre,
    duration: prestation.duree,
    durationLabel: libelleDuree(prestation.duree),
    price: libellePrix(prestation.prix),
    text: prestation.description,
  }));




export type Creneau = { heure: string; disponible: boolean };

/** Période réservable : du lendemain de `aujourdhui` jusqu'à l'horizon. */
export type Periode = { debut: Date; fin: Date };

export function periodeReservable(aujourdhui: Date): Periode {
  const debut = new Date(aujourdhui);
  debut.setHours(0, 0, 0, 0);
  debut.setDate(debut.getDate() + 1);

  const fin = new Date(aujourdhui);
  fin.setHours(0, 0, 0, 0);
  // Jusqu'à combien de mois à l'avance on peut réserver (réglé par l'administrateur).
  fin.setMonth(fin.getMonth() + lireDelais().reservationMois);

  return { debut, fin };
}

/** Créneaux d'un jour (par défaut : disponibilités générales ; sinon, celles d'un agent). */
export type SourceCreneaux = (jour: Date) => Creneau[];

/** Un jour est réservable s'il est ouvré, dans la période et s'il reste un créneau libre. */
export function estReservable(jour: Date, periode: Periode, duree: number, source?: SourceCreneaux): boolean {
  // Créneaux généraux : agence fermée ce jour-là. Créneaux d'un agent : sa propre semaine décide.
  if (!source && plagesDuJour(jour).length === 0) return false;
  if (jour < periode.debut || jour > periode.fin) return false;
  return (source ?? ((date: Date) => creneauxDuJour(date, duree)))(jour).some((creneau) => creneau.disponible);
}

/** Mois affiché dans le calendrier (mois de 0 à 11). */
export type Mois = { annee: number; mois: number };

export function moisDe(jour: Date): Mois {
  return { annee: jour.getFullYear(), mois: jour.getMonth() };
}

export function moisSuivant({ annee, mois }: Mois, decalage: number): Mois {
  const date = new Date(annee, mois + decalage, 1);
  return moisDe(date);
}

export function comparerMois(premierMois: Mois, secondMois: Mois): number {
  return premierMois.annee * 12 + premierMois.mois - (secondMois.annee * 12 + secondMois.mois);
}

/**
 * Cases du calendrier d'un mois, semaines commençant le lundi.
 * `null` = case vide avant le 1er du mois.
 */
export function casesDuMois({ annee, mois }: Mois): Array<Date | null> {
  const premier = new Date(annee, mois, 1);
  const decalageLundi = (premier.getDay() + 6) % 7;
  const nombreDeJours = new Date(annee, mois + 1, 0).getDate();

  const cases: Array<Date | null> = Array.from({ length: decalageLundi }, () => null);
  for (let jour = 1; jour <= nombreDeJours; jour++) {
    cases.push(new Date(annee, mois, jour));
  }
  return cases;
}

export const joursDeLaSemaine = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

const formatMois = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });

export function libelleMois({ annee, mois }: Mois): string {
  return formatMois.format(new Date(annee, mois, 1));
}

/** Créneaux d'une journée pour une durée donnée (disponibilités fictives). */
export function creneauxDuJour(jour: Date, duree: number): Creneau[] {
  const creneaux: Creneau[] = [];
  // Disponibilités fictives mais stables : certains jours sont complets,
  // et certains créneaux sont déjà pris.
  const journeeComplete = jour.getDate() % 9 === 0;

  for (const [debut, fin] of plagesDuJour(jour)) {
    for (let minutes = debut; minutes + duree <= fin; minutes += duree) {
      const pris =
        journeeComplete || (jour.getDate() * 7 + minutes / 15) % 5 === 0;
      creneaux.push({ heure: formatHeure(minutes), disponible: !pris });
    }
  }
  return creneaux;
}

function formatHeure(minutes: number): string {
  const heures = Math.floor(minutes / 60);
  const minutesRestantes = minutes % 60;
  return `${heures} h ${minutesRestantes.toString().padStart(2, "0")}`;
}

const formatJourLong = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function jourLong(jour: Date): string {
  return formatJourLong.format(jour);
}
