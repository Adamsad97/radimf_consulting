/**
 * Dossiers (démarches) du bénéficiaire connecté.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { enDatesDemo } from "@/lib/dates-demo";

export type EtatEtape = "faite" | "en-cours" | "a-venir";
export type EtatDocument = "a-envoyer" | "recu" | "verifie";

export type Dossier = {
  id: string;
  titre: string;
  reference: string;
  /** Agent qui suit le dossier. */
  referent: string;
  /** Changement d'agent récent (transfert ou réaffectation) : le bénéficiaire en est informé. */
  changementReferent?: { precedent: string; date: string };
  ouverture: string;
  statut: "en-cours" | "cloture";
  etapes: { titre: string; date?: string; etat: EtatEtape }[];
  documents: { nom: string; etat: EtatDocument }[];
  /** Documents envoyés de lui-même par le bénéficiaire (url : fichier enregistré, visible par l'agent). */
  complementaires?: { nom: string; envoyeLe: string; url?: string }[];
  /** Observations de RADIMF, visibles par le bénéficiaire. */
  observations: { date: string; texte: string }[];
  comptesRendus: { date: string; titre: string; contenu: string }[];
};

export const libellesEtatDocument: Record<EtatDocument, string> = {
  "a-envoyer": "À envoyer",
  recu: "Reçu",
  verifie: "Vérifié",
};

const dossiers: Dossier[] = enDatesDemo([
  {
    id: "RAD-2026-0142",
    titre: "Renouvellement de titre de séjour",
    reference: "RAD-2026-0142",
    referent: "Aïcha D.",
    changementReferent: { precedent: "Fatou S.", date: "20 novembre 2026" },
    ouverture: "5 novembre 2026",
    statut: "en-cours",
    etapes: [
      { titre: "Premier rendez-vous", date: "5 novembre 2026", etat: "faite" },
      { titre: "Constitution du dossier", etat: "en-cours" },
      { titre: "Dépôt de la demande en préfecture", etat: "a-venir" },
      { titre: "Suivi de la décision", etat: "a-venir" },
    ],
    documents: [
      { nom: "Pièce d'identité ou passeport", etat: "verifie" },
      { nom: "Justificatif de domicile de moins de 3 mois", etat: "recu" },
      { nom: "Dernier titre de séjour ou récépissé", etat: "a-envoyer" },
      { nom: "Trois photos d'identité aux normes", etat: "a-envoyer" },
    ],
    complementaires: [
      { nom: "Attestation d'hébergement.pdf", envoyeLe: "28 novembre 2026", url: "/documents-exemple/liste-pieces-titre-sejour.pdf" },
    ],
    observations: [
      {
        date: "12 novembre 2026",
        texte: "Apportez l'original de votre passeport lors de votre prochain rendez-vous.",
      },
      {
        date: "5 novembre 2026",
        texte: "Faites réaliser des photos d'identité aux normes officielles.",
      },
    ],
    comptesRendus: [
      {
        date: "5 novembre 2026",
        titre: "Premier rendez-vous",
        contenu:
          "Point sur votre situation et sur la date d'expiration de votre titre de séjour. Liste des pièces à réunir remise. Prochaine étape : constitution du dossier.",
      },
    ],
  },
  {
    id: "RAD-2026-0087",
    titre: "Regroupement familial",
    reference: "RAD-2026-0087",
    referent: "Aïcha D.",
    ouverture: "3 mars 2026",
    statut: "cloture",
    etapes: [
      { titre: "Premier rendez-vous", date: "3 mars 2026", etat: "faite" },
      { titre: "Constitution du dossier", date: "28 mars 2026", etat: "faite" },
      { titre: "Dépôt de la demande", date: "15 avril 2026", etat: "faite" },
      { titre: "Clôture de l'accompagnement", date: "2 septembre 2026", etat: "faite" },
    ],
    documents: [],
    observations: [],
    comptesRendus: [
      {
        date: "2 septembre 2026",
        titre: "Clôture de l'accompagnement",
        contenu: "La demande a été déposée et suivie jusqu'à la décision. L'accompagnement est clôturé.",
      },
    ],
  },
]);

export function mesDossiers(): Dossier[] {
  // TODO : récupérer les dossiers du bénéficiaire connecté via l'API.
  return dossiers;
}

export function trouverDossier(id: string): Dossier | undefined {
  // TODO : vérifier côté API que le dossier appartient bien au bénéficiaire connecté.
  return dossiers.find((dossier) => dossier.id === id);
}

/**
 * Document demandé envoyé par le bénéficiaire : il passe « Reçu », en attente de vérification.
 * TODO : envoi réel via l'API (fichier rattaché au dossier, agent prévenu).
 */
export function marquerEnvoye(dossierId: string, nom: string): void {
  const dossier = dossiers.find((dossierDeLaListe) => dossierDeLaListe.id === dossierId);
  const document = dossier?.documents.find((documentDeLaListe) => documentDeLaListe.nom === nom);
  if (document) document.etat = "recu";
}

/**
 * Document complémentaire envoyé par le bénéficiaire (facultatif, non demandé).
 * TODO : envoi réel via l'API (fichier rattaché au dossier, agent prévenu).
 */
export function ajouterComplementaire(dossierId: string, document: { nom: string; envoyeLe: string }): void {
  const dossier = dossiers.find((dossierDeLaListe) => dossierDeLaListe.id === dossierId);
  if (dossier) dossier.complementaires = [...(dossier.complementaires ?? []), document];
}

/** Étape en cours (ou dernière étape si le dossier est clôturé). */
export function etapeActuelle(dossier: { etapes: { titre: string; etat: EtatEtape }[] }): string {
  const enCours = dossier.etapes.find((etape) => etape.etat === "en-cours");
  return (enCours ?? dossier.etapes[dossier.etapes.length - 1]).titre;
}
