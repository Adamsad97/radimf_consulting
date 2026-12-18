/**
 * Dossiers suivis par l'agent connecté.
 * Un agent n'accède QU'AUX dossiers qui lui sont affectés, jamais à ceux d'un autre agent.
 * Il peut transférer un dossier à un collègue (absence…), avec une note de transmission,
 * ou le partager pour avis (tous les agents ou certains) : les invités le consultent
 * sans rien pouvoir modifier et donnent leur avis.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { listeComptes, nomCompte } from "@/lib/comptes";
import { formatDateLongue } from "@/lib/dates";
import { lireDelais } from "@/lib/delais";
import { dossiersDeDemonstration } from "@/lib/dossiers-demo";
import type { EtatEtape } from "@/lib/mes-dossiers";

/** Une pièce refusée repasse « a-envoyer » (avec son motif) : le bénéficiaire doit la renvoyer. */
export type EtatPiece = "a-envoyer" | "a-verifier" | "verifie";

/** Partage pour avis : privé, avec tous les agents, ou avec des agents choisis. */
export type Partage = {
  mode: "prive" | "tous" | "agents";
  /** Agents invités (mode « agents »). */
  agents: string[];
  /** La question posée aux collègues. */
  question: string;
  depuis?: string;
};

/** Avis donné par un agent sur un dossier partagé (ou réponse du responsable). */
export type Avis = { id: string; date: string; auteur: string; texte: string };

/** Note jointe au transfert d'un dossier, pour l'agent qui le reprend. */
export type Transmission = { id: string; date: string; expediteur: string; destinataire: string; note: string };

export type DossierAgent = {
  reference: string;
  /** Agent en charge du dossier : lui seul y a accès. */
  agentId: string;
  titre: string;
  /** Type de dossier (modèle d'étapes et de pièces défini par l'administrateur). */
  typeId?: string;
  beneficiaireId: string;
  beneficiaireNom: string;
  aUnCompte: boolean;
  ouverture: string;
  statut: "en-cours" | "cloture";
  etapes: { id: string; titre: string; etat: EtatEtape; date?: string }[];
  /** Chaque pièce est rattachée à une étape (etapeId) : l'étape ne peut être validée sans elle. */
  pieces: {
    id: string;
    etapeId: string;
    nom: string;
    etat: EtatPiece;
    recuLe?: string;
    /** « agence » : document apporté en main propre (papier), enregistré par l'agent. */
    canal?: "en-ligne" | "agence";
    motif?: string;
    fichier?: string;
  }[];
  suivis: { id: string; date: string; action: string; fait: boolean }[];
  observations: { id: string; date: string; auteur: string; texte: string }[];
  comptesRendus: { id: string; date: string; titre: string; contenu: string }[];
  /** Transferts successifs, du plus récent au plus ancien. */
  transmissions: Transmission[];
  partage: Partage;
  /** Avis des collègues, du plus récent au plus ancien. */
  avis: Avis[];
};

/** Agent connecté : Aïcha D. pour la démonstration. TODO : identifiant lu dans la session. */
export const AGENT_CONNECTE = "agent-1";

export const libellesEtatPiece: Record<EtatPiece, string> = {
  "a-envoyer": "En attente",
  "a-verifier": "À vérifier",
  verifie: "Vérifié",
};

/** Dossiers modifiés en mémoire (partage, avis, transfert) tant que l'API n'est pas branchée. */
const dossiers = dossiersDeDemonstration;

/** L'agent du dossier est suspendu, et l'agent connecté est son suppléant. */
export function enSuppleance(dossier: DossierAgent): boolean {
  const responsable = listeComptes().find((compte) => compte.id === dossier.agentId);
  return responsable?.suspension?.suppleantId === AGENT_CONNECTE && !responsable.actif;
}

/** Dossiers de l'agent connecté (et ceux qu'il reprend en suppléance), jamais ceux des autres. TODO : filtrés par l'API. */
export function dossiersDeLAgent(): DossierAgent[] {
  return dossiers.filter((dossier) => dossier.agentId === AGENT_CONNECTE || enSuppleance(dossier));
}

/** Le dossier d'un collègue est-il partagé avec cet agent ? */
function estPartageAvec(dossier: DossierAgent, agentId: string): boolean {
  if (dossier.agentId === agentId) return false;
  return dossier.partage.mode === "tous" || (dossier.partage.mode === "agents" && dossier.partage.agents.includes(agentId));
}

/** Dossiers de collègues partagés avec l'agent connecté pour avis. */
export function dossiersPartagesAvecMoi(): DossierAgent[] {
  return dossiers.filter((dossier) => estPartageAvec(dossier, AGENT_CONNECTE));
}

/**
 * Accès de l'agent connecté à un dossier : le sien (modifiable), ou celui d'un collègue
 * partagé avec lui (consultation seule). Tout autre dossier est introuvable.
 */
export function accesDossier(reference: string): { dossier: DossierAgent; lecture: boolean } | undefined {
  const dossier = dossiers.find((dossierDeLaListe) => dossierDeLaListe.reference === reference);
  if (!dossier) return undefined;
  if (dossier.agentId === AGENT_CONNECTE || enSuppleance(dossier)) return { dossier, lecture: false };
  if (estPartageAvec(dossier, AGENT_CONNECTE)) return { dossier, lecture: true };
  return undefined;
}

/** Nom d'un agent (vue administrateur). */
export function nomAgentDossier(agentId: string): string {
  const compte = listeComptes().find((compteDeLaListe) => compteDeLaListe.id === agentId);
  return compte ? nomCompte(compte) : "Agent inconnu";
}

/** Nom de l'agent responsable du dossier (« Vous » pour l'agent connecté). */
export function nomResponsable(dossier: DossierAgent): string {
  return dossier.agentId === AGENT_CONNECTE ? "Vous" : nomAgentDossier(dossier.agentId);
}

/** Enregistre un changement du dossier (partage, avis). TODO : via l'API, inscrit au journal. */
export function enregistrerDossier(dossier: DossierAgent): void {
  const index = dossiers.findIndex((dossierDeLaListe) => dossierDeLaListe.reference === dossier.reference);
  if (index >= 0) dossiers[index] = dossier;
}

/** Tous les dossiers (supervision de l'administrateur uniquement). */
export function tousLesDossiers(): DossierAgent[] {
  return dossiers;
}

/**
 * Transfère un dossier à un autre agent, avec la note de transmission.
 * L'agent qui transfère perd aussitôt l'accès au dossier.
 * TODO : via l'API (nouvel agent et bénéficiaire prévenus, action inscrite au journal).
 */
export function transfererDossier(dossier: DossierAgent, agentId: string, transmission: Transmission): DossierAgent {
  const transfere = { ...dossier, agentId, transmissions: [transmission, ...dossier.transmissions] };
  const index = dossiers.findIndex((dossierDeLaListe) => dossierDeLaListe.reference === dossier.reference);
  if (index >= 0) dossiers[index] = transfere;
  return transfere;
}

export function piecesAVerifier(dossier: DossierAgent): number {
  return dossier.pieces.filter((piece) => piece.etat === "a-verifier").length;
}


/** Date du jour au format « 26 novembre 2026 » (à appeler dans un gestionnaire d'événement). */
export function aujourdhuiFormate(): string {
  return formatDateLongue.format(new Date());
}

/** Date dans N jours, au format « 3 décembre 2026 » (à appeler dans un gestionnaire d'événement). */
export function dansNJours(jours: number): string {
  const date = new Date();
  date.setDate(date.getDate() + jours);
  return formatDateLongue.format(date);
}

/** Délai de relance automatique après une demande de pièce (réglé par l'administrateur). */
export const DELAI_RELANCE_JOURS = lireDelais().relanceJours;

/** Pièces de l'étape qui ne sont pas encore vérifiées (elles bloquent sa validation). */
export function piecesBloquantes(dossier: Pick<DossierAgent, "pieces">, etapeId: string) {
  return dossier.pieces.filter((piece) => piece.etapeId === etapeId && piece.etat !== "verifie");
}

/** Format d'une date AAAA-MM-JJ saisie dans un champ date. */
export function formaterDateIso(dateIso: string): string {
  const [annee, mois, jour] = dateIso.split("-").map(Number);
  return formatDateLongue.format(new Date(annee, mois - 1, jour));
}

let compteur = 0;
export function nouvelIdDossier(prefixe: string): string {
  compteur += 1;
  return `${prefixe}-n${compteur}`;
}
