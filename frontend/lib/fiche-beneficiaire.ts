/**
 * Fiche bénéficiaire (vue agent) : dossiers et historique des accompagnements.
 * Seuls les dossiers de l'agent connecté y figurent (jamais ceux d'un autre agent).
 * Données fictives tant que le back-end n'est pas branché.
 */

import { dossiersDeLAgent } from "@/lib/dossiers-agent";
import { enDatesDemo } from "@/lib/dates-demo";

export type DossierResume = {
  reference: string;
  titre: string;
  statut: "en-cours" | "cloture";
};

export type EvenementHistorique = {
  date: string;
  libelle: string;
  agent: string;
};


const historiques: Record<string, EvenementHistorique[]> = enDatesDemo({
  "b-1": [
    { date: "23 novembre 2026", libelle: "Rendez-vous effectué · Accompagnement administratif", agent: "Vous" },
    { date: "14 novembre 2026", libelle: "Document reçu : justificatif de domicile", agent: "—" },
    { date: "12 novembre 2026", libelle: "Message envoyé : pièces manquantes", agent: "Vous" },
    { date: "5 novembre 2026", libelle: "Premier rendez-vous · ouverture du dossier RAD-2026-0142", agent: "Vous" },
    { date: "2 septembre 2026", libelle: "Clôture du dossier RAD-2026-0087", agent: "Fatou S." },
  ],
});

const resume = ({ reference, titre, statut }: DossierResume): DossierResume => ({ reference, titre, statut });

/** Dossiers de ce bénéficiaire suivis par l'agent connecté. TODO : via l'API. */
export function dossiersDe(id: string): DossierResume[] {
  return dossiersDeLAgent().filter((dossier) => dossier.beneficiaireId === id).map(resume);
}

export function historiqueDe(id: string): EvenementHistorique[] {
  // TODO : récupérer l'historique des accompagnements via l'API.
  return historiques[id] ?? [];
}

/**
 * Dossiers existants auxquels un bénéficiaire peut être associé (ex. dossier familial) :
 * uniquement les dossiers en cours de l'agent connecté.
 */
export function dossiersAssociables(): DossierResume[] {
  return dossiersDeLAgent().filter((dossier) => dossier.statut === "en-cours").map(resume);
}

let dernierNumero = 169;
/**
 * Référence d'un nouveau dossier (fictive).
 * TODO : la référence sera attribuée par l'API à la création du dossier.
 */
export function prochaineReference(): string {
  dernierNumero += 1;
  return `RAD-2026-${String(dernierNumero).padStart(4, "0")}`;
}
