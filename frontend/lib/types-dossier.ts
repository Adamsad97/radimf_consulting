/**
 * Types de dossier et leurs étapes prévues : source unique, définie par l'administrateur.
 * À l'ouverture d'un dossier, l'agent choisit un type ; le dossier reçoit ses étapes,
 * qu'il valide ensuite une à une (sans pouvoir en inventer).
 * Utilisable côté serveur et côté client ; l'état modifiable est dans types-dossier-memoire.ts.
 * Données fictives tant que le back-end n'est pas branché.
 */

/** Étape prévue, avec les pièces habituellement demandées à cette étape. */
export type EtapeModele = { id: string; titre: string; pieces: string[] };
export type TypeDossier = { id: string; nom: string; etapes: EtapeModele[] };

/** Étapes d'un type : un titre, ou [titre, pièces attendues]. */
const etapes = (prefixe: string, liste: Array<string | [string, string[]]>): EtapeModele[] =>
  liste.map((definitionEtape, index) => {
    const [titre, pieces] = typeof definitionEtape === "string" ? [definitionEtape, []] : definitionEtape;
    return { id: `${prefixe}-e${index + 1}`, titre, pieces };
  });

/** Les domaines d'intervention de RADIMF (cahier des charges). */
export const typesDossierInitiaux: TypeDossier[] = [
  {
    id: "titre-sejour",
    nom: "Titre de séjour (demande ou renouvellement)",
    etapes: etapes("titre-sejour", [
      "Premier rendez-vous",
      ["Constitution du dossier", [
        "Pièce d'identité ou passeport",
        "Justificatif de domicile de moins de 3 mois",
        "Dernier titre de séjour ou récépissé",
        "Trois photos d'identité aux normes",
        "Dernier avis d'imposition",
      ]],
      ["Dépôt de la demande en préfecture", ["Convocation de la préfecture"]],
      ["Suivi de la décision", ["Récépissé de la demande"]],
    ]),
  },
  {
    id: "asile",
    nom: "Demande d'asile",
    etapes: etapes("asile", [
      ["Premier rendez-vous", ["Attestation de demande d'asile", "Justificatif d'hébergement", "Acte de naissance"]],
      "Préparation du récit",
      ["Dépôt de la demande", ["Formulaire OFPRA signé"]],
      ["Préparation de l'entretien", ["Convocation à l'entretien"]],
      "Suivi de la décision",
    ]),
  },
  {
    id: "mna",
    nom: "Mineur non accompagné (MNA)",
    etapes: etapes("mna", [
      "Premier accueil",
      ["Évaluation de la situation", ["Document d'identité (si disponible)", "Ordonnance de placement"]],
      "Orientation vers les services compétents",
      "Suivi",
    ]),
  },
  {
    id: "regroupement",
    nom: "Regroupement familial",
    etapes: etapes("regroupement", [
      "Premier rendez-vous",
      ["Constitution du dossier", [
        "Pièce d'identité ou passeport",
        "Justificatifs de ressources des 12 derniers mois",
        "Bail ou titre de propriété",
        "Actes de naissance des membres de la famille",
      ]],
      "Dépôt de la demande",
      "Suivi de la décision",
    ]),
  },
  {
    id: "mediation",
    nom: "Médiation interculturelle",
    etapes: etapes("mediation", ["Premier entretien", "Médiation", "Bilan"]),
  },
  {
    id: "orientation",
    nom: "Information et orientation administrative",
    etapes: etapes("orientation", ["Premier échange", "Orientation"]),
  },
];

/** Pièces attendues d'une étape de dossier (rapprochée du modèle par son titre). */
export function piecesAttendues(types: TypeDossier[], typeId: string | undefined, titreEtape: string): string[] {
  const type = types.find((typeDossier) => typeDossier.id === typeId);
  return type?.etapes.find((etape) => etape.titre === titreEtape)?.pieces ?? [];
}

/** Erreurs d'un type de dossier : nom, au moins une étape, titres remplis et distincts. */
export function erreursType(type: Pick<TypeDossier, "nom" | "etapes">, autresNoms: string[]): string[] {
  const erreurs: string[] = [];
  const nom = type.nom.trim();
  if (!nom) erreurs.push("Indiquez le nom du type de dossier.");
  else if (autresNoms.some((autreNom) => autreNom.trim().toLowerCase() === nom.toLowerCase())) erreurs.push("Un autre type de dossier porte déjà ce nom.");
  if (type.etapes.length === 0) erreurs.push("Prévoyez au moins une étape.");
  if (type.etapes.some((etape) => !etape.titre.trim())) erreurs.push("Chaque étape doit avoir un titre.");
  const titres = type.etapes.map((etape) => etape.titre.trim().toLowerCase()).filter(Boolean);
  if (new Set(titres).size !== titres.length) erreurs.push("Deux étapes portent le même titre.");
  return erreurs;
}
