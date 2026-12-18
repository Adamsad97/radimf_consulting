/**
 * Tableaux de bord : types et outils communs (lignes, alertes, activité, semaines, évolutions).
 * Les données de chaque espace : tableau-de-bord-agent.ts, -admin.ts, -beneficiaire.ts.
 */

import { ajouterJours, debutSemaine, depuisDateIso, versDateIso } from "@/lib/dates";
import type { EntreeJournal } from "@/lib/journal";
import { majuscule } from "@/lib/texte";

export type Ligne = {
  id: string;
  titre: string;
  detail?: string;
  etiquette?: string;
  /** Colonne horaire à gauche (activité, rendez-vous). */
  horaire?: { heure: string; jour: string };
  /** Avancement de 0 à 1 (barre sous le détail). */
  progression?: number;
  lien: { href: string; libelle: string };
};

/** Point d'attention de l'administrateur : niveau, constat, action à mener. */
export type Alerte = {
  id: string;
  niveau: "urgent" | "attention";
  titre: string;
  detail: string;
  lien: { href: string; libelle: string };
};

/** Entrée du fil d'activité, avec son jour (« Hier »…) et son heure déjà mis en forme. */
export type EntreeActivite = Pick<EntreeJournal, "id" | "quand" | "auteur" | "role" | "type" | "action" | "objet"> & {
  /** Date ISO (AAAA-MM-JJ), pour filtrer par jour. */
  date: string;
  jour: string;
  heure: string;
  initiales: string;
};

export const formatJourCourt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

/** « Auj. » ou « 2 déc. » pour la colonne horaire. */
export function jourCourt(dateIso: string, aujourdhui: string): string {
  return dateIso === aujourdhui ? "Auj." : formatJourCourt.format(depuisDateIso(dateIso));
}

const formatJourNumerique = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit" });

/** Une valeur par semaine, de la plus ancienne à la semaine en cours (libellé : le lundi, « 23/11 »). */
export function parSemaine(maintenant: Date, historique: number[], actuelle: number) {
  const valeurs = [...historique, actuelle];
  return valeurs.map((valeur, index) => ({
    libelle: formatJourNumerique.format(ajouterJours(debutSemaine(maintenant), -7 * (valeurs.length - 1 - index))),
    valeur,
    courant: index === valeurs.length - 1,
  }));
}

/** « +3 vs semaine dernière ». */
export function evolution(actuelle: number, precedente: number, periode = "vs semaine dernière") {
  const ecart = actuelle - precedente;
  return {
    texte: ecart === 0 ? `stable ${periode}` : `${ecart > 0 ? "+" : "−"}${Math.abs(ecart)} ${periode}`,
    sens: ecart > 0 ? ("hausse" as const) : ecart < 0 ? ("baisse" as const) : ("stable" as const),
  };
}

const formatDate = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** « Vendredi 27 novembre 2026 ». */
export const dateDuJour = (maintenant: Date) => majuscule(formatDate.format(maintenant));

/** Lundi et dimanche de la semaine en cours, au format AAAA-MM-JJ. */
export function semaineEnCours(maintenant: Date) {
  const lundi = debutSemaine(maintenant);
  return { lundi: versDateIso(lundi), dimanche: versDateIso(ajouterJours(lundi, 6)) };
}

export const totalNonLus = (conversations: { nonLus: number }[]) =>
  conversations.reduce((cumul, conversation) => cumul + conversation.nonLus, 0);
