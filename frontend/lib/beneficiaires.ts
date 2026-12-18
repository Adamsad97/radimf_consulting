/**
 * Bénéficiaires suivis (vue agent).
 * Données fictives tant que le back-end n'est pas branché.
 */

import { normaliser } from "@/lib/texte";

export type Beneficiaire = {
  id: string;
  nom: string;
  prenoms: string;
  telephone: string;
  email: string;
  dossier?: string;
  /** Le bénéficiaire a-t-il créé son compte (espace personnel) ? */
  aUnCompte: boolean;
  /** Date d'anonymisation (droit à l'effacement) : nom et coordonnées effacés. */
  anonymiseLe?: string;
};

const beneficiaires: Beneficiaire[] = [
  { id: "b-1", nom: "K.", prenoms: "Aminata", telephone: "06 12 34 56 14", email: "aminata@exemple.fr", dossier: "RAD-2026-0142", aUnCompte: true },
  { id: "b-2", nom: "D.", prenoms: "Ibrahim", telephone: "06 23 45 67 81", email: "ibrahim.d@exemple.fr", dossier: "RAD-2026-0151", aUnCompte: true },
  { id: "b-3", nom: "L.", prenoms: "Marie", telephone: "06 34 56 78 37", email: "marie.l@exemple.fr", aUnCompte: false },
];

/** Volume fictif réaliste (~120 personnes) pour tester la recherche. */
const prenomsFictifs = ["Amadou", "Fatoumata", "Mohamed", "Aïcha", "Ousmane", "Mariam", "Ali", "Nadia", "Karim", "Awa", "Youssouf", "Leïla", "Moussa", "Sofia", "Bakary", "Hawa", "Omar", "Inès", "Abdoulaye", "Salimata"];
const initialesFictives = ["A.", "B.", "C.", "D.", "F.", "K.", "M.", "N.", "S.", "T.", "Y.", "Z."];
const volumeFictif: Beneficiaire[] = prenomsFictifs.flatMap((prenoms, indexPrenoms) =>
  initialesFictives.slice(0, 6).map((nom, indexInitiales) => {
    const numero = indexPrenoms * 6 + indexInitiales;
    // Une personne sur sept est suivie sans adresse e-mail (et donc sans compte en ligne).
    const sansEmail = numero % 7 === 3;
    return {
      id: `bf-${numero}`,
      nom,
      prenoms,
      telephone: `06 ${String(20 + (numero % 80)).padStart(2, "0")} 45 78 ${String(10 + (numero % 90)).padStart(2, "0")}`,
      email: sansEmail ? "" : `${normaliser(prenoms)}.${normaliser(nom).replace(".", "")}@exemple.fr`,
      dossier: numero % 3 === 0 ? `RAD-2026-${String(200 + numero).padStart(4, "0")}` : undefined,
      aUnCompte: numero % 2 === 0 && !sansEmail,
    };
  }),
);

export function listeBeneficiaires(): Beneficiaire[] {
  // TODO : récupérer les bénéficiaires autorisés pour l'agent via l'API.
  return [...beneficiaires, ...volumeFictif];
}

export function trouverBeneficiaire(id: string): Beneficiaire | undefined {
  // TODO : récupérer la fiche via l'API (si l'agent y est autorisé).
  return listeBeneficiaires().find((beneficiaire) => beneficiaire.id === id);
}

export function nomComplet(beneficiaire: Pick<Beneficiaire, "nom" | "prenoms">): string {
  return `${beneficiaire.prenoms} ${beneficiaire.nom}`;
}
