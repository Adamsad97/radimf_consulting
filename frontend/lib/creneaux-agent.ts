/**
 * Créneaux libres d'un agent : ses horaires de travail, moins ses absences,
 * ses créneaux bloqués et ses rendez-vous déjà pris.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { rdvsDeLAgent } from "@/lib/agenda";
import { depuisDateIso, minutesDe, versDateIso } from "@/lib/dates";
import { absences, blocages, enMinutes, semaineType } from "@/lib/disponibilites";
import { estFerme } from "@/lib/fermetures";
import type { Creneau } from "@/lib/rendez-vous";

import { consultationDuRdv } from "@/lib/rendez-vous";
const NOMS_JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

/** « 9 h 00 » : même format que l'agenda. */
function heureAgenda(minutes: number): string {
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

/** Les deux intervalles [début, fin[ se chevauchent-ils ? */
const chevauche = (debutPremier: number, finPremier: number, debutSecond: number, finSecond: number) =>
  debutPremier < finSecond && debutSecond < finPremier;

function indisponibilites(agentId: string, jour: Date, ignorerRdvId?: string): Array<[number, number]> {
  const dateIso = versDateIso(jour);
  const occupes: Array<[number, number]> = rdvsDeLAgent()
    .filter((rdv) => rdv.agentId === agentId && rdv.date === dateIso && rdv.statut !== "annule" && rdv.id !== ignorerRdvId)
    .map((rdv) => [minutesDe(rdv.heure), minutesDe(rdv.heure) + consultationDuRdv(rdv).duration]);
  // TODO : blocages et absences propres à chaque agent (via l'API). Ici, ceux de l'agent de démonstration.
  if (agentId === "moi") {
    blocages()
      .filter((blocage) => blocage.date === dateIso)
      .forEach((blocage) => occupes.push([enMinutes(blocage.debut), enMinutes(blocage.fin)]));
  }
  return occupes;
}

/** Agent absent, ou agence fermée ce jour-là (fermeture exceptionnelle). */
function estAbsent(agentId: string, jour: Date): boolean {
  const dateIso = versDateIso(jour);
  if (estFerme(dateIso)) return true;
  if (agentId !== "moi") return false;
  return absences().some((absence) => absence.du <= dateIso && dateIso <= absence.au);
}

/** Créneaux d'un agent pour un jour et une durée donnés (disponibles ou non). */
export function creneauxDeLAgent(agentId: string, jour: Date, duree: number, ignorerRdvId?: string): Creneau[] {
  const travail = semaineType().find((jourTravail) => jourTravail.jour === NOMS_JOURS[jour.getDay()]);
  if (!travail?.actif || estAbsent(agentId, jour)) return [];
  const occupes = indisponibilites(agentId, jour, ignorerRdvId);
  const creneaux: Creneau[] = [];
  for (const plage of travail.plages) {
    for (let debut = enMinutes(plage.debut); debut + duree <= enMinutes(plage.fin); debut += duree) {
      const libre = !occupes.some(([debutOccupe, finOccupe]) => chevauche(debut, debut + duree, debutOccupe, finOccupe));
      creneaux.push({ heure: heureAgenda(debut), disponible: libre });
    }
  }
  return creneaux;
}

/** Le créneau (date AAAA-MM-JJ, heure « 9 h 00 ») est-il libre chez cet agent ? */
export function creneauLibre(agentId: string, dateIso: string, heure: string, duree: number, ignorerRdvId?: string): boolean {
  const jour = depuisDateIso(dateIso);
  const travail = semaineType().find((jourTravail) => jourTravail.jour === NOMS_JOURS[jour.getDay()]);
  if (!travail?.actif || estAbsent(agentId, jour)) return false;
  const debut = minutesDe(heure);
  const dansHoraires = travail.plages.some((plage) => debut >= enMinutes(plage.debut) && debut + duree <= enMinutes(plage.fin));
  if (!dansHoraires) return false;
  return !indisponibilites(agentId, jour, ignorerRdvId).some(([debutOccupe, finOccupe]) => chevauche(debut, debut + duree, debutOccupe, finOccupe));
}
