/**
 * Agenda de l'agent connecté.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { semaineType } from "@/lib/disponibilites";
import { NOMS_JOURS, agenceOuverteLe } from "@/lib/horaires";
import { ajouterJours, depuisDateIso, minutesDe, versDateIso } from "@/lib/dates";
import { enDatesDemo } from "@/lib/dates-demo";

export type Agent = { id: string; nom: string };

/** Agents autorisés (dans l'espace agent, l'agent connecté est « moi »). */
export const agents: Agent[] = [
  { id: "moi", nom: "Aïcha D." },
  { id: "agent-2", nom: "Fatou S." },
  { id: "agent-3", nom: "Karim M." },
];

export type StatutRdvAgent = "confirme" | "effectue" | "absent" | "annule";

export type RdvAgent = {
  id: string;
  date: string; // AAAA-MM-JJ
  heure: string;
  consultationId: string;
  agentId: string;
  statut: StatutRdvAgent;
  motifAnnulation?: string;
  beneficiaire: {
    nom: string;
    telephone: string;
    email: string;
    /** Faux pour une personne sans compte (rendez-vous pris pour elle). */
    aUnCompte: boolean;
  };
  /** Fiche du bénéficiaire (pour retrouver ses rendez-vous lors d'une réaffectation). */
  beneficiaireId?: string;
  dossier?: string;
};

export const libellesStatutAgent: Record<StatutRdvAgent, string> = {
  confirme: "Confirmé",
  effectue: "Effectué",
  absent: "Absent",
  annule: "Annulé",
};

let rdvs: RdvAgent[] = enDatesDemo([
  { id: "a1", date: "2026-11-23", heure: "9 h 00", consultationId: "accompagnement", agentId: "moi", statut: "effectue",
    beneficiaire: { nom: "Aminata K.", telephone: "06 •• •• •• 14", email: "a.k••••@exemple.fr", aUnCompte: true }, beneficiaireId: "b-1", dossier: "RAD-2026-0142" },
  { id: "a2", date: "2026-11-24", heure: "14 h 00", consultationId: "orientation", agentId: "moi", statut: "confirme",
    beneficiaire: { nom: "Youssef B.", telephone: "07 •• •• •• 52", email: "y.b••••@exemple.fr", aUnCompte: false } },
  { id: "a3", date: "2026-11-25", heure: "15 h 00", consultationId: "orientation", agentId: "moi", statut: "confirme",
    beneficiaire: { nom: "Marie L.", telephone: "06 •• •• •• 37", email: "m.l••••@exemple.fr", aUnCompte: true }, beneficiaireId: "b-3" },
  { id: "a4", date: "2026-11-26", heure: "10 h 00", consultationId: "accompagnement", agentId: "moi", statut: "confirme",
    beneficiaire: { nom: "Ibrahim D.", telephone: "06 •• •• •• 81", email: "i.d••••@exemple.fr", aUnCompte: true }, beneficiaireId: "b-2", dossier: "RAD-2026-0151" },
  { id: "a5", date: "2026-11-27", heure: "9 h 15", consultationId: "orientation", agentId: "moi", statut: "annule",
    beneficiaire: { nom: "Sarah T.", telephone: "07 •• •• •• 09", email: "s.t••••@exemple.fr", aUnCompte: false } },
  { id: "a6", date: "2026-12-03", heure: "10 h 00", consultationId: "accompagnement", agentId: "moi", statut: "confirme",
    beneficiaire: { nom: "Aminata K.", telephone: "06 •• •• •• 14", email: "a.k••••@exemple.fr", aUnCompte: true }, beneficiaireId: "b-1", dossier: "RAD-2026-0142" },
  { id: "a8", date: "2026-12-02", heure: "9 h 00", consultationId: "accompagnement", agentId: "moi", statut: "confirme",
    beneficiaire: { nom: "Ibrahim D.", telephone: "06 •• •• •• 81", email: "i.d••••@exemple.fr", aUnCompte: true }, beneficiaireId: "b-2", dossier: "RAD-2026-0151" },
  { id: "a7", date: "2026-11-18", heure: "14 h 00", consultationId: "orientation", agentId: "moi", statut: "absent",
    beneficiaire: { nom: "Moussa C.", telephone: "06 •• •• •• 66", email: "m.c••••@exemple.fr", aUnCompte: false } },
  // Agendas des autres agents (visibles par l'administrateur).
  { id: "b1", date: "2026-11-26", heure: "9 h 00", consultationId: "orientation", agentId: "agent-2", statut: "confirme",
    beneficiaire: { nom: "Nadia R.", telephone: "06 •• •• •• 23", email: "n.r••••@exemple.fr", aUnCompte: true } },
  { id: "b2", date: "2026-11-26", heure: "9 h 15", consultationId: "accompagnement", agentId: "agent-2", statut: "confirme",
    beneficiaire: { nom: "Omar F.", telephone: "07 •• •• •• 45", email: "o.f••••@exemple.fr", aUnCompte: false } },
  { id: "b3", date: "2026-11-27", heure: "14 h 00", consultationId: "orientation", agentId: "agent-2", statut: "confirme",
    beneficiaire: { nom: "Léa P.", telephone: "06 •• •• •• 70", email: "l.p••••@exemple.fr", aUnCompte: true } },
  { id: "b4", date: "2026-12-03", heure: "10 h 30", consultationId: "accompagnement", agentId: "agent-2", statut: "confirme",
    beneficiaire: { nom: "Hawa S.", telephone: "06 •• •• •• 31", email: "h.s••••@exemple.fr", aUnCompte: false } },
  { id: "c2", date: "2026-12-04", heure: "10 h 00", consultationId: "orientation", agentId: "agent-3", statut: "confirme",
    beneficiaire: { nom: "Samba N.", telephone: "06 •• •• •• 58", email: "s.n••••@exemple.fr", aUnCompte: true }, dossier: "RAD-2026-0160" },
  { id: "c1", date: "2026-11-25", heure: "10 h 00", consultationId: "accompagnement", agentId: "agent-3", statut: "confirme",
    beneficiaire: { nom: "Samba N.", telephone: "06 •• •• •• 58", email: "s.n••••@exemple.fr", aUnCompte: true }, dossier: "RAD-2026-0160" },
]);

export function rdvsDeLAgent(): RdvAgent[] {
  // TODO : récupérer les rendez-vous via l'API (ceux de l'agent connecté ; tous pour l'administrateur).
  return rdvs;
}

/** Identifiant d'agenda d'un compte agent (le compte de démonstration « agent-1 » est « moi »). */
export function agendaDuCompte(compteId: string): string {
  return compteId === "agent-1" ? "moi" : compteId;
}

/** Rendez-vous confirmés et à venir d'un bénéficiaire, chez un agent donné. */
export function rdvsAVenir(beneficiaireId: string, agentId: string, maintenant: Date): RdvAgent[] {
  return rdvs.filter(
    (rdv) => rdv.beneficiaireId === beneficiaireId && rdv.agentId === agentId && rdv.statut === "confirme" && !estPasse(rdv, maintenant),
  );
}

let compteurRdv = 0;
/** Programme un nouveau rendez-vous (confirmé d'emblée : créneau libre). */
export function ajouterRdv(rdv: Omit<RdvAgent, "id" | "statut">): void {
  // TODO : enregistrer via l'API (bénéficiaire et agent prévenus).
  compteurRdv += 1;
  rdvs = [...rdvs, { ...rdv, id: `nouveau-rdv-${compteurRdv}`, statut: "confirme" }];
}

/** Transfère un rendez-vous à un autre agent, au même créneau ou à un autre. */
export function transfererRdv(id: string, agentId: string, date: string, heure: string): void {
  // TODO : enregistrer via l'API (bénéficiaire et agents prévenus).
  rdvs = rdvs.map((rdv) => (rdv.id === id ? { ...rdv, agentId, date, heure } : rdv));
}

/**
 * Nom d'un agent. Dans l'espace agent, l'agent connecté est « Vous » ;
 * dans l'espace administrateur (`vueAdmin`), chacun est désigné par son nom.
 */
export function nomAgent(id: string, vueAdmin = false): string {
  if (id === "moi" && !vueAdmin) return "Vous";
  return agents.find((agent) => agent.id === id)?.nom ?? "—";
}

/** Rendez-vous d'un jour donné, triés par heure. */
export function rdvsDuJour(liste: RdvAgent[], jour: Date): RdvAgent[] {
  const dateIso = versDateIso(jour);
  return liste
    .filter((rdv) => rdv.date === dateIso)
    .sort((premierRdv, secondRdv) => minutesDe(premierRdv.heure) - minutesDe(secondRdv.heure));
}

/** Les 7 jours (lundi → dimanche) d'une semaine. */
export function joursSemaine(lundi: Date): Date[] {
  return [0, 1, 2, 3, 4, 5, 6].map((decalage) => ajouterJours(lundi, decalage));
}

/**
 * Colonnes de l'agenda : les jours où l'agence ouvre, ceux où l'agent travaille
 * (week-end compris), et tout jour qui porte un rendez-vous.
 */
export function joursAffiches(lundi: Date, liste: RdvAgent[]): Date[] {
  // TODO : semaine type de l'agent affiché (via l'API) ; ici, celle de l'agent de démonstration.
  const travailles = new Set(semaineType().filter((jourTravail) => jourTravail.actif).map((jourTravail) => jourTravail.jour));
  return joursSemaine(lundi).filter((jour) => {
    const nom = NOMS_JOURS[jour.getDay()];
    return agenceOuverteLe(nom) || travailles.has(nom) || liste.some((rdv) => rdv.date === versDateIso(jour) && rdv.statut !== "annule");
  });
}

/** Vrai si le rendez-vous a déjà eu lieu (ou a lieu en ce moment). */
export function estPasse(rdv: RdvAgent, maintenant: Date): boolean {
  const debut = depuisDateIso(rdv.date);
  debut.setMinutes(minutesDe(rdv.heure));
  return debut.getTime() <= maintenant.getTime();
}

const formatJourCourt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const formatJourMois = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const formatJourSansAnnee = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

export function jourCourt(jour: Date): string {
  return formatJourCourt.format(jour);
}

const formatJourSemaine = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });

/** En-tête de colonne : « lun. » et 23. */
export function enteteJour(jour: Date): { jourSemaine: string; numero: number } {
  return { jourSemaine: formatJourSemaine.format(jour), numero: jour.getDate() };
}

/** « Semaine du 23 au 29 novembre 2026 » ou « du 30 novembre au 6 décembre 2026 ». */
export function libelleSemaine(lundi: Date): string {
  const dimanche = ajouterJours(lundi, 6);
  const debut =
    lundi.getMonth() === dimanche.getMonth()
      ? String(lundi.getDate())
      : formatJourSansAnnee.format(lundi);
  return `Semaine du ${debut} au ${formatJourMois.format(dimanche)}`;
}
