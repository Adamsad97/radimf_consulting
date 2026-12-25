/**
 * Dossiers fictifs : ne servent plus qu'aux tableaux de bord, tant qu'ils ne sont pas branchés sur l'API.
 */

import { listeComptes } from "@/lib/comptes";
import { dossiersDeDemonstration } from "@/lib/dossiers-demo";
import type { EtatEtape } from "@/lib/mes-dossiers";

/** Une pièce refusée repasse « a-envoyer » (avec son motif) : le bénéficiaire doit la renvoyer. */
type EtatPiece = "a-envoyer" | "a-verifier" | "verifie";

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
type Avis = { id: string; date: string; auteur: string; texte: string };

/** Note jointe au transfert d'un dossier, pour l'agent qui le reprend. */
type Transmission = { id: string; date: string; expediteur: string; destinataire: string; note: string };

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

/** Agent connecté : Aïcha D. pour la démonstration. */
export const AGENT_CONNECTE = "agent-1";

/** L'agent du dossier est suspendu, et l'agent connecté est son suppléant. */
function enSuppleance(dossier: DossierAgent): boolean {
  const responsable = listeComptes().find((compte) => compte.id === dossier.agentId);
  return responsable?.suspension?.suppleantId === AGENT_CONNECTE && !responsable.actif;
}

/** Dossiers de l'agent connecté, et ceux qu'il reprend en suppléance. */
export const dossiersDeLAgent = (): DossierAgent[] =>
  dossiersDeDemonstration.filter((dossier) => dossier.agentId === AGENT_CONNECTE || enSuppleance(dossier));

export const tousLesDossiers = (): DossierAgent[] => dossiersDeDemonstration;
