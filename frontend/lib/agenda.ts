/**
 * Rendez-vous fictifs des tableaux de bord et des fermetures, tant que ces écrans ne lisent pas l'API.
 * Les agendas, eux, sont lus dans l'API (components/agenda).
 */

import { depuisDateIso, minutesDe } from "@/lib/dates";
import { enDatesDemo } from "@/lib/dates-demo";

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

const rdvs: RdvAgent[] = enDatesDemo([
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

/** Vrai si le rendez-vous a déjà eu lieu (ou a lieu en ce moment). */
export function estPasse(rdv: RdvAgent, maintenant: Date): boolean {
  const debut = depuisDateIso(rdv.date);
  debut.setMinutes(minutesDe(rdv.heure));
  return debut.getTime() <= maintenant.getTime();
}
