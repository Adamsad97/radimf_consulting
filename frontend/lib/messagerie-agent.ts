/**
 * Conversations de l'agent connecté avec les bénéficiaires.
 * Données fictives tant que le back-end n'est pas branché.
 */

import type { Conversation } from "@/lib/messagerie";
import { enDatesDemo } from "@/lib/dates-demo";

const conversations: Conversation[] = enDatesDemo([
  {
    id: "ca-1",
    sujet: "Renouvellement de titre de séjour",
    interlocuteur: "Aminata K.",
    dossier: "RAD-2026-0142",
    nonLus: 1,
    messages: [
      { id: "a1", auteur: "moi", dateHeure: "12 novembre 2026 à 09:40",
        texte: "Bonjour, nous avons bien reçu votre passeport. Il nous manque encore votre dernier titre de séjour et vos photos d'identité." },
      { id: "a2", auteur: "autre", dateHeure: "12 novembre 2026 à 18:05",
        texte: "Bonjour, merci. Je vous envoie mon titre de séjour cette semaine." },
      { id: "a3", auteur: "autre", dateHeure: "14 novembre 2026 à 10:12",
        texte: "J'ai déposé mon justificatif de domicile dans mon espace." },
    ],
  },
  {
    id: "ca-2",
    sujet: "Demande d'asile",
    interlocuteur: "Ibrahim D.",
    dossier: "RAD-2026-0151",
    nonLus: 2,
    messages: [
      { id: "b1", auteur: "autre", dateHeure: "20 novembre 2026 à 08:55",
        texte: "Bonjour, j'ai envoyé l'attestation et le justificatif d'hébergement." },
      { id: "b2", auteur: "autre", dateHeure: "24 novembre 2026 à 17:20",
        texte: "Est-ce que je dois venir avec un interprète au prochain rendez-vous ?" },
    ],
  },
  {
    id: "ca-3",
    sujet: "Question sur les ateliers",
    interlocuteur: "Marie L.",
    nonLus: 0,
    messages: [
      { id: "c1", auteur: "autre", dateHeure: "2 novembre 2026 à 11:15", texte: "Bonjour, les ateliers sont-ils ouverts à tous ?" },
      { id: "c2", auteur: "moi", dateHeure: "3 novembre 2026 à 09:02",
        texte: "Bonjour, oui, les ateliers sont ouverts à tous, sur inscription. Nous vous tiendrons informée des prochaines dates." },
    ],
  },
]);

export function conversationsAgent(): Conversation[] {
  // TODO : récupérer les conversations de l'agent connecté via l'API.
  return conversations;
}
