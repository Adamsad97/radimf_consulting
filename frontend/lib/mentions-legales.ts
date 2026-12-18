/**
 * Informations légales de RADIMF : source unique des pages « Mentions légales » et
 * « Confidentialité » et des liens du pied de page.
 * TODO : à compléter avec les informations réelles (et à faire valider), puis
 * modifiables par l'administrateur via l'API.
 */
export const mentionsLegales = {
  raisonSociale: "",
  formeJuridique: "",
  siret: "",
  adresseSiege: "",
  directeurPublication: "",
  hebergeur: { nom: "", adresse: "", telephone: "" },
  /** Durée de conservation des dossiers après la fin de l'accompagnement. */
  dureeConservation: "",
  /** Réseaux sociaux : un lien n'apparaît que s'il est renseigné. */
  reseaux: { facebook: "", instagram: "", linkedin: "" },
};

/** Valeur affichée, ou « À compléter » tant qu'elle est vide. */
export const ouACompleter = (valeur: string) => valeur || "À compléter";

export const libellesReseaux: Record<keyof typeof mentionsLegales.reseaux, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
};
