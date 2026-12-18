/**
 * Délais de la plateforme : source unique, définie par l'administrateur.
 * Données fictives tant que le back-end n'est pas branché.
 */

export type Delais = {
  /** Jusqu'à combien de mois à l'avance le public peut réserver. */
  reservationMois: number;
  /** Jusqu'à combien d'heures avant le rendez-vous le bénéficiaire peut le modifier ou l'annuler en ligne. */
  modificationHeures: number;
  /** Relance automatique d'une pièce demandée et non reçue, au bout de N jours. */
  relanceJours: number;
  /** Durée de validité d'un lien d'envoi sécurisé (personne sans compte), en jours. */
  lienJours: number;
};

/** Valeurs permises pour chaque délai (contrôle de saisie). */
export const bornesDelais: Record<keyof Delais, { min: number; max: number }> = {
  reservationMois: { min: 1, max: 12 },
  modificationHeures: { min: 1, max: 168 },
  relanceJours: { min: 1, max: 30 },
  lienJours: { min: 1, max: 30 },
};

const delais: Delais = {
  reservationMois: 3,
  modificationHeures: 24,
  relanceJours: 7,
  lienJours: 7,
};

export function lireDelais(): Delais {
  // TODO : récupérer les délais via l'API.
  return delais;
}
