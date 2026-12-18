/**
 * Prestations et tarifs : source unique, définie par l'administrateur.
 * Utilisée par la page « Tarifs » du site et par la prise de rendez-vous
 * (seules les prestations « réservables en ligne » y sont proposées).
 * Données fictives tant que le back-end n'est pas branché.
 */

export type Prestation = {
  id: string;
  titre: string;
  /** Durée en minutes. */
  duree: number;
  /** Prix en euros ; null = gratuit. */
  prix: number | null;
  description: string;
  /** Proposée dans la prise de rendez-vous en ligne. */
  reservable: boolean;
};

/** Durées proposées dans le paramétrage (en minutes). */
export const dureesPossibles = [15, 30, 45, 60, 90, 120, 180];

const prestations: Prestation[] = [
  {
    id: "orientation",
    titre: "Orientation initiale",
    duree: 15,
    prix: null,
    description: "Premier échange pour comprendre votre besoin et vous orienter.",
    reservable: true,
  },
  {
    id: "accompagnement",
    titre: "Accompagnement administratif",
    duree: 60,
    prix: 40,
    description:
      "Compréhension des courriers, aide à l'organisation des pièces, démarches numériques et préparation de rendez-vous.",
    reservable: true,
  },
  {
    id: "atelier",
    titre: "Atelier pratique",
    duree: 120,
    prix: 220,
    description: "Groupe jusqu'à 12 personnes.",
    reservable: false,
  },
];

export function listePrestations(): Prestation[] {
  // TODO : récupérer les prestations via l'API.
  return prestations;
}

/** « 15 minutes », « 1 heure », « 1 h 30 », « 2 heures ». */
export function libelleDuree(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`;
  const heures = Math.floor(minutes / 60);
  const reste = minutes % 60;
  if (reste) return `${heures} h ${String(reste).padStart(2, "0")}`;
  return heures > 1 ? `${heures} heures` : "1 heure";
}

/** Durée courte pour les espaces réduits : « 15 min », « 1 h », « 1 h 30 ». */
export function libelleDureeCourte(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const reste = minutes % 60;
  return reste ? `${Math.floor(minutes / 60)} h ${String(reste).padStart(2, "0")}` : `${minutes / 60} h`;
}

/** « Gratuit » ou « 40 € ». */
export function libellePrix(prix: number | null): string {
  if (prix === null || prix === 0) return "Gratuit";
  // « 40 € » pour un montant rond, « 55,50 € » sinon.
  const decimales = Number.isInteger(prix) ? 0 : 2;
  return `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: 2 }).format(prix)} €`;
}

let compteur = 0;
export function nouvelIdPrestation(): string {
  compteur += 1;
  return `prestation-n${compteur}`;
}
