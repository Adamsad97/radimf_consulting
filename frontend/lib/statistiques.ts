/**
 * Statistiques de l'activité (supervision de l'administrateur).
 * Données fictives tant que le back-end n'est pas branché.
 */

import { affectationsInitiales, agentsAffectables, compterParAgent } from "@/lib/affectations";
import { etatCompte, nomCompte, type EtatCompte } from "@/lib/comptes";
import { typesDossierInitiaux } from "@/lib/types-dossier";

export type Periode = "mois" | "trimestre" | "annee";

export const libellesPeriode: Record<Periode, string> = {
  mois: "Ce mois-ci",
  trimestre: "3 derniers mois",
  annee: "Cette année",
};

const formatMois = new Intl.DateTimeFormat("fr-FR", { month: "long" });

/** Nom de la période d'un rapport, à la date donnée : « novembre 2026 », « septembre à novembre 2026 », « année 2026 ». */
export function libellePeriodeRapport(periode: Periode, jour: Date): string {
  const annee = jour.getFullYear();
  if (periode === "annee") return `année ${annee}`;
  if (periode === "mois") return `${formatMois.format(jour)} ${annee}`;
  const debut = new Date(annee, jour.getMonth() - 2, 1);
  return `${formatMois.format(debut)}${debut.getFullYear() !== annee ? ` ${debut.getFullYear()}` : ""} à ${formatMois.format(jour)} ${annee}`;
}

/** Facteur fictif pour faire varier les volumes selon la période. */
const facteur: Record<Periode, number> = { mois: 1, trimestre: 3, annee: 11 };

export type ChiffreCle = { id: string; libelle: string; valeur: string; detail: string };

/** Chiffres clés de la période, regroupés par thème (un bloc par thème sur la page Statistiques). */
export function chiffresCles(periode: Periode) {
  // TODO : calculés par l'API sur la période choisie.
  const facteurPeriode = facteur[periode];
  const effectues = 64 * facteurPeriode;
  const absents = 5 * facteurPeriode;
  return {
    rendezVous: [
      { id: "rdv", libelle: "Effectués", valeur: String(effectues), detail: "sur la période" },
      { id: "a-venir", libelle: "À venir", valeur: String(18 * facteurPeriode), detail: "déjà programmés" },
      { id: "absence", libelle: "Taux d'absence", valeur: `${Math.round((absents / (effectues + absents)) * 100)} %`, detail: `${absents} rendez-vous manqués` },
    ],
    beneficiairesDossiers: [
      { id: "nouveaux", libelle: "Nouveaux bénéficiaires", valeur: String(21 * facteurPeriode), detail: `dont ${8 * facteurPeriode} sans compte en ligne` },
      { id: "ouverts", libelle: "Dossiers ouverts", valeur: String(17 * facteurPeriode), detail: `${11 * facteurPeriode} clôturés sur la période` },
      { id: "pieces", libelle: "Pièces à vérifier", valeur: "6", detail: "en attente aujourd'hui" },
    ],
    messagerie: [
      { id: "messages", libelle: "Messages reçus", valeur: String(93 * facteurPeriode), detail: "sur la période" },
      { id: "delai", libelle: "Délai de réponse", valeur: "1 jour", detail: "en moyenne" },
    ],
  } satisfies Record<string, ChiffreCle[]>;
}

export type LigneValeur = { libelle: string; valeur: number };

/** Dossiers en cours, par type de dossier. */
export function dossiersParType(periode: Periode): LigneValeur[] {
  const volumesDeBase = [14, 9, 3, 7, 4, 12];
  const facteurPeriode = facteur[periode];
  return typesDossierInitiaux.map((typeDossier, index) => ({ libelle: typeDossier.nom, valeur: (volumesDeBase[index] ?? 2) * (facteurPeriode > 1 ? Math.ceil(facteurPeriode / 2) : 1) }));
}

export type ChargeAgent = { nom: string; etat: EtatCompte; beneficiaires: number; rendezVous: number; dossiers: number };

/** Charge de chaque agent : bénéficiaires suivis, rendez-vous de la période, dossiers en cours. */
export function chargeParAgent(periode: Periode): ChargeAgent[] {
  const nombres = compterParAgent(affectationsInitiales());
  const facteurPeriode = facteur[periode];
  return agentsAffectables().map((agent, index) => ({
    nom: nomCompte(agent),
    etat: etatCompte(agent),
    beneficiaires: nombres[agent.id] ?? 0,
    rendezVous: agent.actif ? [26, 21, 17][index % 3] * facteurPeriode : 0,
    dossiers: agent.actif ? [19, 15, 11][index % 3] : 0,
  }));
}
