/**
 * Liens d'envoi sécurisé (solution de secours pour les personnes sans compte).
 * Données fictives tant que le back-end n'est pas branché : le lien sera
 * généré par un agent et vérifié par l'API.
 */

import { enDatesDemo } from "@/lib/dates-demo";

export type StatutLien = "actif" | "expire" | "utilise" | "inconnu";

export type LienDepot = {
  statut: StatutLien;
  /** Référence du dossier auquel les documents seront rattachés. */
  dossier?: string;
  /** Date d'expiration affichée (le lien expire après une durée courte). */
  expiration?: string;
  /** Destinataire du code de vérification, masqué. */
  destinataireCode?: string;
  /** Pièces demandées par l'agent. */
  piecesDemandees?: string[];
};

const liensFictifs: Record<string, LienDepot> = enDatesDemo({
  "DEMO-2026": {
    statut: "actif",
    dossier: "RAD-2026-0142",
    expiration: "2 décembre 2026",
    destinataireCode: "a••••@exemple.fr",
    piecesDemandees: [
      "Pièce d'identité ou passeport",
      "Justificatif de domicile de moins de 3 mois",
      "Dernier titre de séjour ou récépissé",
    ],
  },
  EXPIRE: { statut: "expire" },
  UTILISE: { statut: "utilise" },
});

export function trouverLienDepot(jeton: string): LienDepot {
  // TODO : vérifier le jeton auprès de l'API une fois le back-end disponible.
  return liensFictifs[jeton] ?? { statut: "inconnu" };
}
