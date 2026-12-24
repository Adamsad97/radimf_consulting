/**
 * Appareils connectés : sessions ouvertes de chaque compte (appareil, navigateur, lieu approximatif, activité).
 * Une personne peut déconnecter ses autres appareils ; l'administrateur, n'importe quelle session du personnel.
 * Données fictives, modifiables en mémoire, tant que le back-end n'est pas branché ; hook : lib/sessions-actives-memoire.ts.
 * TODO : l'API liste les sessions et les invalide (la personne déconnectée doit se reconnecter).
 */

import { enDatesDemo } from "@/lib/dates-demo";

export type SessionActive = {
  id: string;
  compteId: string;
  appareil: string;
  navigateur: string;
  /** Lieu approximatif, déduit de l'adresse réseau. */
  lieu: string;
  ouverteLe: string;
  derniereActivite: string;
  /** Session de l'appareil utilisé en ce moment (ne se déconnecte pas d'ici : bouton « Se déconnecter »). */
  actuelle?: boolean;
};

const session = (id: string, compteId: string, appareil: string, navigateur: string, lieu: string, ouverteLe: string, derniereActivite: string,
  actuelle = false): SessionActive => ({ id, compteId, appareil, navigateur, lieu, ouverteLe, derniereActivite, actuelle });

const sessionsInitiales: SessionActive[] = enDatesDemo([
  session("s-1", "admin-1", "Ordinateur", "Chrome sur Windows", "Poitiers, France", "2026-12-02T08:05", "2026-12-02T10:40", true),
  session("s-2", "admin-1", "Téléphone", "Safari sur iPhone", "Poitiers, France", "2026-11-30T19:12", "2026-12-01T21:03"),
  session("s-3", "agent-1", "Ordinateur", "Firefox sur Windows", "Poitiers, France", "2026-12-02T08:30", "2026-12-02T10:38", true),
  session("s-4", "agent-1", "Tablette", "Chrome sur Android", "Niort, France", "2026-11-28T14:02", "2026-11-29T09:15"),
  session("s-5", "agent-2", "Ordinateur", "Edge sur Windows", "Poitiers, France", "2026-12-02T08:55", "2026-12-02T10:21"),
  session("s-6", "agent-3", "Ordinateur", "Chrome sur macOS", "Châtellerault, France", "2026-12-02T09:10", "2026-12-02T10:02"),
  session("s-7", "agent-3", "Téléphone", "Chrome sur Android", "Lyon, France", "2026-12-01T23:47", "2026-12-01T23:52"),
  session("s-8", "admin-2", "Ordinateur", "Firefox sur Ubuntu", "Poitiers, France", "2026-12-01T13:20", "2026-12-01T17:45"),
  session("s-9", "b-1", "Téléphone", "Chrome sur Android", "Poitiers, France", "2026-12-02T07:58", "2026-12-02T08:04", true),
  session("s-10", "b-1", "Ordinateur", "Edge sur Windows (médiathèque)", "Poitiers, France", "2026-11-27T15:30", "2026-11-27T16:10"),
], "2026-12-02");

let sessions = sessionsInitiales;
const abonnes = new Set<() => void>();

export function abonnerSessionsActives(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}
export const listeSessionsActives = () => sessions;
export const sessionsActivesDeDepart = () => sessionsInitiales;

function retirer(garder: (sessionOuverte: SessionActive) => boolean): void {
  sessions = sessions.filter(garder);
  abonnes.forEach((abonne) => abonne());
}

/** Déconnecte un appareil. */
export const deconnecterSession = (id: string) => retirer((sessionOuverte) => sessionOuverte.id !== id);

/** Déconnecte tous les appareils du compte, sauf celui utilisé en ce moment. */
export const deconnecterAutresSessions = (compteId: string) =>
  retirer((sessionOuverte) => sessionOuverte.compteId !== compteId || Boolean(sessionOuverte.actuelle));
