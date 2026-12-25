/** Coordonnées de l'agence, réglées par l'administrateur (Paramétrage › Coordonnées de l'agence). */
export type Agency = {
  name: string;
  slogan: string;
  /** Affichée seulement si elle est renseignée. */
  postalAddress: string;
  serviceArea: string;
  phoneNumber: string;
  email: string;
};

/** Valeurs d'origine de l'API : affichées si elle n'a encore jamais répondu. */
export const defaultAgency: Agency = {
  name: "RADIMF",
  slogan: "Le bon chemin ensemble.",
  postalAddress: "",
  serviceArea: "Poitiers · partout en France",
  phoneNumber: "06 58 00 79 28",
  email: "radimf.conseils@outlook.com",
};

export const getPhoneLink = (phoneNumber: string) => `tel:${phoneNumber.replaceAll(" ", "")}`;
