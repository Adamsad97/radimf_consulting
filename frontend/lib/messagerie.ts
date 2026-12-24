/**
 * Messagerie du bénéficiaire connecté.
 * Données fictives tant que le back-end n'est pas branché.
 */

import { enDatesDemo } from "@/lib/dates-demo";

type PieceJointe = {
  nom: string;
  url: string;
  taille: string;
  /**
   * Document envoyé par le bénéficiaire : rattaché à son dossier et plus
   * consultable par lui (seule la trace de l'envoi est affichée).
   */
  confidentielle?: boolean;
};

export type MessageConversation = {
  id: string;
  /** « moi » = la personne connectée ; « autre » = son interlocuteur. */
  auteur: "moi" | "autre";
  dateHeure: string;
  texte: string;
  pieceJointe?: PieceJointe;
};

export type Conversation = {
  id: string;
  sujet: string;
  dossier?: string;
  /** Nom affiché pour l'interlocuteur (par défaut « RADIMF », côté bénéficiaire). */
  interlocuteur?: string;
  nonLus: number;
  messages: MessageConversation[];
};

const conversations: Conversation[] = enDatesDemo([
  {
    id: "conv-1",
    sujet: "Renouvellement de titre de séjour",
    dossier: "RAD-2026-0142",
    nonLus: 1,
    messages: [
      {
        id: "m1",
        auteur: "autre",
        dateHeure: "12 novembre 2026 à 09:40",
        texte:
          "Bonjour, nous avons bien reçu votre passeport. Il nous manque encore votre dernier titre de séjour et vos photos d'identité.",
      },
      {
        id: "m2",
        auteur: "moi",
        dateHeure: "12 novembre 2026 à 18:05",
        texte: "Bonjour, merci. Je vous envoie mon titre de séjour cette semaine.",
      },
      {
        id: "m3",
        auteur: "autre",
        dateHeure: "14 novembre 2026 à 10:30",
        texte: "Merci. Vous trouverez ci-joint la liste complète des pièces à fournir.",
        pieceJointe: {
          nom: "liste-pieces-titre-sejour.pdf",
          url: "/documents-exemple/liste-pieces-titre-sejour.pdf",
          taille: "1 Ko",
        },
      },
    ],
  },
  {
    id: "conv-2",
    sujet: "Question sur les ateliers",
    nonLus: 0,
    messages: [
      {
        id: "m4",
        auteur: "moi",
        dateHeure: "2 novembre 2026 à 11:15",
        texte: "Bonjour, les ateliers sont-ils ouverts à tous ?",
      },
      {
        id: "m5",
        auteur: "autre",
        dateHeure: "3 novembre 2026 à 09:02",
        texte:
          "Bonjour, oui, les ateliers sont ouverts à tous, sur inscription. Nous vous tiendrons informé des prochaines dates.",
      },
    ],
  },
]);

export function mesConversations(): Conversation[] {
  // TODO : récupérer les conversations du bénéficiaire connecté via l'API.
  return conversations;
}

const formatDateHeure = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Date et heure au format « 25 novembre 2026 à 10:12 ». */
export function maintenantFormate(maintenant: Date): string {
  return formatDateHeure.format(maintenant);
}
