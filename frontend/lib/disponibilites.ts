/**
 * Disponibilités de l'agent connecté : semaine type, créneaux bloqués, absences.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { amplitudeOuverture, enMinutes, heureLisible, type JourTravail } from "@/lib/horaires";
import { enDatesDemo } from "@/lib/dates-demo";

// Types et outils d'heures communs aux horaires d'ouverture (lib/horaires.ts).
export { enHeure, enMinutes, heureLisible, type JourTravail, type Plage } from "@/lib/horaires";
export type Blocage = { id: string; date: string; debut: string; fin: string; motif: string };
export type MotifAbsence = "conges" | "formation" | "maladie" | "autre";
export type Absence = {
  id: string;
  du: string;
  au: string;
  motif: MotifAbsence;
  /** Motif saisi quand « Autre » est choisi. */
  precision?: string;
};

/** Libellé affiché d'une absence : le motif saisi pour « Autre », sinon celui de la liste. */
export const libelleAbsence = (absence: Absence) =>
  absence.motif === "autre" && absence.precision ? absence.precision : libellesMotifAbsence[absence.motif];

export const libellesMotifAbsence: Record<MotifAbsence, string> = {
  conges: "Congés",
  formation: "Formation",
  maladie: "Arrêt maladie",
  autre: "Autre",
};

/** Cadre des disponibilités des agents : horaires d'ouverture fixés par l'administrateur. */
export const ouverture = amplitudeOuverture();

let compteur = 0;
/** Identifiant unique pour un élément ajouté. */
export function nouvelId(prefixe: string): string {
  compteur += 1;
  return `${prefixe}-${compteur}-${Math.round(performance.now())}`;
}

type OptionsVerification = {
  /** Bornes à respecter (horaires d'ouverture pour un agent ; aucune pour l'agence elle-même). */
  bornes?: { debut: string; fin: string } | null;
  /** Libellé de la case d'activité du jour, rappelé dans le message (« Travaillé », « Ouvert »). */
  libelleActif?: string;
};

/** Erreurs d'une journée : plage inversée, hors bornes, chevauchement, journée sans plage. */
export function erreursPlages(jour: JourTravail, options: OptionsVerification = {}): string[] {
  const { bornes = ouverture, libelleActif = "Travaillé" } = options;
  if (!jour.actif) return [];
  const erreurs: string[] = [];
  const triees = [...jour.plages].sort((premierePlage, secondePlage) => enMinutes(premierePlage.debut) - enMinutes(secondePlage.debut));
  for (const plage of triees) {
    if (enMinutes(plage.fin) <= enMinutes(plage.debut)) {
      erreurs.push(`${jour.jour} : la plage ${heureLisible(plage.debut)} – ${heureLisible(plage.fin)} se termine avant de commencer.`);
    } else if (bornes && (plage.debut < bornes.debut || plage.fin > bornes.fin)) {
      erreurs.push(`${jour.jour} : la plage ${heureLisible(plage.debut)} – ${heureLisible(plage.fin)} dépasse les horaires d'ouverture.`);
    }
  }
  for (let position = 1; position < triees.length; position++) {
    if (enMinutes(triees[position].debut) < enMinutes(triees[position - 1].fin)) {
      erreurs.push(`${jour.jour} : des plages se chevauchent.`);
      break;
    }
  }
  if (jour.plages.length === 0) erreurs.push(`${jour.jour} : ajoutez au moins une plage ou décochez « ${libelleActif} ».`);
  return erreurs;
}

/** Les 7 jours, du lundi au dimanche : certaines structures travaillent le week-end. */
const JOURS_SEMAINE = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

// Exemple : l'agent travaille du lundi au vendredi, le mercredi matin seulement.
let semaine: JourTravail[] = JOURS_SEMAINE.map((jour) => {
  const travaille = jour !== "Samedi" && jour !== "Dimanche";
  return {
    jour,
    actif: travaille,
    plages: !travaille
      ? []
      : jour === "Mercredi"
        ? [{ id: `${jour}-1`, debut: "09:00", fin: "12:00" }]
        : [
            { id: `${jour}-1`, debut: "09:00", fin: "12:00" },
            { id: `${jour}-2`, debut: "14:00", fin: "17:00" },
          ],
  };
});

let listeBlocages: Blocage[] = enDatesDemo([{ id: "blo-1", date: "2026-12-08", debut: "14:00", fin: "15:00", motif: "Réunion d'équipe" }]);
let listeAbsences: Absence[] = enDatesDemo([{ id: "abs-1", du: "2026-12-21", au: "2027-01-01", motif: "conges" }]);

/*
 * Lecture et enregistrement des disponibilités de l'agent de démonstration.
 * Gardées en mémoire pendant la navigation : un créneau bloqué ou une absence ajoutés
 * sont aussitôt retirés des créneaux proposés (programmation, déplacement, affectation).
 * TODO : lire et enregistrer via l'API.
 */
export function semaineType(): JourTravail[] {
  return semaine;
}

export function enregistrerSemaineType(nouvelle: JourTravail[]): void {
  semaine = nouvelle;
}

export function blocages(): Blocage[] {
  return listeBlocages;
}

export function enregistrerBlocages(liste: Blocage[]): void {
  listeBlocages = liste;
}

export function absences(): Absence[] {
  return listeAbsences;
}

export function enregistrerAbsences(liste: Absence[]): void {
  listeAbsences = liste;
}
