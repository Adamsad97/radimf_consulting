import type { NomPictogramme } from "@/components/icones/Pictogramme";
import { enDatesDemo } from "@/lib/dates-demo";

/**
 * Notifications du bénéficiaire connecté.
 * Données fictives tant que le back-end n'est pas branché.
 */

export type Notification = {
  id: string;
  icone: NomPictogramme;
  texte: string;
  dateHeure: string;
  /** Page à ouvrir au clic. */
  lien: string;
  lue: boolean;
};

const notifications: Notification[] = enDatesDemo([
  {
    id: "n-5",
    icone: "personne",
    texte: "Votre dossier « Renouvellement de titre de séjour » est désormais suivi par Aïcha D.",
    dateHeure: "20 novembre 2026 à 11:00",
    lien: "/espace-beneficiaire/mes-demarches/RAD-2026-0142",
    lue: false,
  },
  {
    id: "n-4",
    icone: "message",
    texte: "Nouveau message de RADIMF : « Renouvellement de titre de séjour ».",
    dateHeure: "14 novembre 2026 à 10:30",
    lien: "/espace-beneficiaire/messagerie",
    lue: false,
  },
  {
    id: "n-3",
    icone: "document",
    texte: "Nouveau document disponible : liste des pièces à fournir.",
    dateHeure: "14 novembre 2026 à 10:30",
    lien: "/espace-beneficiaire/documents",
    lue: false,
  },
  {
    id: "n-2",
    icone: "calendrier",
    texte: "Rappel : rendez-vous le jeudi 3 décembre 2026 à 10 h 00.",
    dateHeure: "12 novembre 2026 à 08:00",
    lien: "/espace-beneficiaire/rendez-vous",
    lue: true,
  },
  {
    id: "n-1",
    icone: "coche",
    texte: "Votre document « passeport.pdf » a été vérifié.",
    dateHeure: "7 novembre 2026 à 16:45",
    lien: "/espace-beneficiaire/documents",
    lue: true,
  },
]);

export function mesNotifications(): Notification[] {
  // TODO : récupérer les notifications du bénéficiaire connecté via l'API.
  return notifications;
}
