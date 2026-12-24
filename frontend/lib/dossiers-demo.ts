/**
 * Dossiers de démonstration (données fictives tant que le back-end n'est pas branché).
 * « agent-1 » : Aïcha D., l'agent connecté de la démonstration.
 */

import type { DossierAgent, Partage } from "@/lib/dossiers-agent";
import { enDatesDemo } from "@/lib/dates-demo";

const PRIVE: Partage = { mode: "prive", agents: [], question: "" };

export const dossiersDeDemonstration: DossierAgent[] = enDatesDemo([
  {
    reference: "RAD-2026-0142",
    agentId: "agent-1",
    partage: PRIVE,
    avis: [],
    titre: "Renouvellement de titre de séjour",
    typeId: "titre-sejour",
    beneficiaireId: "b-1",
    beneficiaireNom: "Aminata K.",
    aUnCompte: true,
    ouverture: "5 novembre 2026",
    statut: "en-cours",
    etapes: [
      { id: "e1", titre: "Premier rendez-vous", etat: "faite", date: "5 novembre 2026" },
      { id: "e2", titre: "Constitution du dossier", etat: "en-cours" },
      { id: "e3", titre: "Dépôt de la demande en préfecture", etat: "a-venir" },
      { id: "e4", titre: "Suivi de la décision", etat: "a-venir" },
    ],
    pieces: [
      { id: "p1", etapeId: "e2", nom: "Pièce d'identité ou passeport", etat: "verifie", recuLe: "6 novembre 2026",
        fichier: "/documents-exemple/liste-pieces-titre-sejour.pdf" },
      { id: "p2", etapeId: "e2", nom: "Justificatif de domicile de moins de 3 mois", etat: "a-verifier", recuLe: "14 novembre 2026",
        fichier: "/documents-exemple/liste-pieces-titre-sejour.pdf" },
      { id: "p3", etapeId: "e2", nom: "Dernier titre de séjour ou récépissé", etat: "a-envoyer" },
      { id: "p4", etapeId: "e2", nom: "Trois photos d'identité aux normes", etat: "a-envoyer" },
    ],
    suivis: [
      { id: "s1", date: "2 décembre 2026", action: "Relancer pour le titre de séjour et les photos", fait: false },
      { id: "s2", date: "12 novembre 2026", action: "Envoyer la liste des pièces", fait: true },
    ],
    observations: [
      { id: "o1", date: "12 novembre 2026", auteur: "Fatou S.",
        texte: "Titre de séjour actuel expire le 15 janvier : prioriser le dépôt avant le 15 décembre." },
    ],
    comptesRendus: [
      { id: "c1", date: "5 novembre 2026", titre: "Premier rendez-vous",
        contenu: "Point sur la situation et la date d'expiration du titre de séjour. Liste des pièces à réunir remise." },
    ],
    transmissions: [
      { id: "t0", date: "20 novembre 2026", expediteur: "Fatou S.", destinataire: "Aïcha D.",
        note: "Je passe à mi-temps : je vous confie Mme K. Liste des pièces remise ; il manque le titre de séjour et les photos. " +
          "Urgence : titre actuel valable jusqu'au 15 janvier, viser un dépôt avant le 15 décembre." },
    ],
  },
  {
    reference: "RAD-2026-0151",
    agentId: "agent-1",
    partage: PRIVE,
    avis: [],
    titre: "Demande d'asile",
    typeId: "asile",
    beneficiaireId: "b-2",
    beneficiaireNom: "Ibrahim D.",
    aUnCompte: false,
    ouverture: "18 novembre 2026",
    statut: "en-cours",
    etapes: [
      { id: "e1", titre: "Premier rendez-vous", etat: "en-cours" },
      { id: "e2", titre: "Préparation du récit", etat: "a-venir" },
      { id: "e3", titre: "Dépôt de la demande", etat: "a-venir" },
    ],
    pieces: [
      { id: "p1", etapeId: "e1", nom: "Attestation de demande d'asile", etat: "a-verifier", recuLe: "20 novembre 2026",
        fichier: "/documents-exemple/compte-rendu-premier-rendez-vous.pdf" },
      { id: "p2", etapeId: "e1", nom: "Justificatif d'hébergement", etat: "a-verifier", recuLe: "20 novembre 2026",
        canal: "agence" },
      { id: "p3", etapeId: "e1", nom: "Acte de naissance", etat: "a-envoyer" },
    ],
    suivis: [],
    observations: [],
    comptesRendus: [],
    transmissions: [
      {
        id: "t1",
        date: "21 novembre 2026",
        expediteur: "Fatou S.",
        destinataire: "Vous",
        note:
          "Premier rendez-vous fait le 18/11 : M. D. est hébergé chez un cousin (justificatif apporté à l'agence, à vérifier). " +
          "Reste l'acte de naissance, qu'il doit faire venir du pays : prévoir un délai. " +
          "Pas de compte en ligne : le joindre par e-mail ou par téléphone, de préférence le matin.",
      },
    ],
  },
  {
    reference: "RAD-2026-0087",
    agentId: "agent-1",
    partage: PRIVE,
    avis: [],
    titre: "Regroupement familial",
    typeId: "regroupement",
    beneficiaireId: "b-1",
    beneficiaireNom: "Aminata K.",
    aUnCompte: true,
    ouverture: "3 mars 2026",
    statut: "cloture",
    etapes: [
      { id: "e1", titre: "Premier rendez-vous", etat: "faite", date: "3 mars 2026" },
      { id: "e2", titre: "Dépôt de la demande", etat: "faite", date: "15 avril 2026" },
      { id: "e3", titre: "Clôture de l'accompagnement", etat: "faite", date: "2 septembre 2026" },
    ],
    pieces: [],
    suivis: [],
    observations: [],
    comptesRendus: [
      { id: "c1", date: "2 septembre 2026", titre: "Clôture de l'accompagnement",
        contenu: "La demande a été déposée et suivie jusqu'à la décision." },
    ],
    transmissions: [],
  },
  // Dossier d'une collègue, partagé avec tous les agents pour avis : visible en consultation seule.
  {
    reference: "RAD-2026-0158",
    agentId: "agent-3",
    partage: {
      mode: "tous",
      agents: [],
      question:
        "M. T. a eu deux employeurs en 2025, avec 3 mois sans activité entre les deux. " +
        "Faut-il une attestation pour cette période, ou les bulletins de salaire suffisent-ils ?",
      depuis: "24 novembre 2026",
    },
    avis: [
      { id: "av1", date: "25 novembre 2026", auteur: "Fatou S.",
        texte: "J'ai eu le cas en septembre : la préfecture a demandé l'attestation Pôle emploi (France Travail) pour la période sans activité." },
    ],
    titre: "Demande de naturalisation",
    beneficiaireId: "b-10",
    beneficiaireNom: "Moussa T.",
    aUnCompte: true,
    ouverture: "10 novembre 2026",
    statut: "en-cours",
    etapes: [
      { id: "e1", titre: "Premier rendez-vous", etat: "faite", date: "10 novembre 2026" },
      { id: "e2", titre: "Constitution du dossier", etat: "en-cours" },
      { id: "e3", titre: "Dépôt de la demande", etat: "a-venir" },
    ],
    pieces: [
      { id: "p1", etapeId: "e2", nom: "Bulletins de salaire 2025", etat: "verifie", recuLe: "18 novembre 2026",
        fichier: "/documents-exemple/compte-rendu-premier-rendez-vous.pdf" },
      { id: "p3", etapeId: "e2", nom: "Attestation de l'employeur actuel", etat: "a-verifier", recuLe: "24 novembre 2026",
        fichier: "/documents-exemple/liste-pieces-titre-sejour.pdf" },
      { id: "p2", etapeId: "e2", nom: "Avis d'imposition 2025", etat: "a-envoyer" },
    ],
    suivis: [],
    observations: [],
    comptesRendus: [],
    transmissions: [],
  },
  // Dossier encore confié à un agent désactivé : à réaffecter par l'administrateur.
  {
    reference: "RAD-2026-0149",
    agentId: "agent-4",
    partage: PRIVE,
    avis: [],
    titre: "Médiation interculturelle",
    typeId: "mediation",
    beneficiaireId: "b-11",
    beneficiaireNom: "Léa P.",
    aUnCompte: true,
    ouverture: "16 novembre 2026",
    statut: "en-cours",
    etapes: [
      { id: "e1", titre: "Premier rendez-vous", etat: "faite", date: "16 novembre 2026" },
      { id: "e2", titre: "Médiation", etat: "en-cours" },
    ],
    pieces: [],
    suivis: [],
    observations: [],
    comptesRendus: [],
    transmissions: [],
  },
  // Dossier d'une agente suspendue (Nadia B.) : repris par sa suppléante, l'agente connectée.
  {
    reference: "RAD-2026-0163",
    agentId: "agent-5",
    partage: PRIVE,
    avis: [],
    titre: "Titre de séjour (demande ou renouvellement)",
    typeId: "titre-sejour",
    beneficiaireId: "bf-12",
    beneficiaireNom: "Mohamed A.",
    aUnCompte: true,
    ouverture: "19 novembre 2026",
    statut: "en-cours",
    etapes: [
      { id: "e1", titre: "Premier rendez-vous", etat: "faite", date: "19 novembre 2026" },
      { id: "e2", titre: "Constitution du dossier", etat: "en-cours" },
    ],
    pieces: [
      { id: "p1", etapeId: "e2", nom: "Pièce d'identité ou passeport", etat: "a-verifier", recuLe: "25 novembre 2026",
        fichier: "/documents-exemple/liste-pieces-titre-sejour.pdf" },
      { id: "p2", etapeId: "e2", nom: "Justificatif de domicile de moins de 3 mois", etat: "a-envoyer" },
    ],
    suivis: [],
    observations: [],
    comptesRendus: [],
    transmissions: [],
  },
  // Dossier d'un autre agent, non partagé : jamais visible par l'agent connecté.
  {
    reference: "RAD-2026-0160",
    agentId: "agent-3",
    partage: PRIVE,
    avis: [],
    titre: "Regroupement familial",
    typeId: "regroupement",
    beneficiaireId: "b-9",
    beneficiaireNom: "Samba N.",
    aUnCompte: true,
    ouverture: "25 novembre 2026",
    statut: "en-cours",
    etapes: [
      { id: "e1", titre: "Premier rendez-vous", etat: "faite", date: "25 novembre 2026" },
      { id: "e2", titre: "Constitution du dossier", etat: "en-cours" },
    ],
    pieces: [],
    suivis: [],
    observations: [],
    comptesRendus: [],
    transmissions: [],
  },
]);
