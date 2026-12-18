/**
 * Prénom et nom tapés dans une recherche, transmis à la page de création d'une fiche
 * en mémoire (navigation sans rechargement) : jamais dans l'adresse (historique, journaux du serveur).
 */
type PreRemplissage = { prenoms: string; nom: string };

let enAttente: PreRemplissage | null = null;

export const memoriserPreRemplissage = (valeurs: PreRemplissage) => { enAttente = valeurs; };
export const lirePreRemplissage = () => enAttente;
/** Après usage : une prochaine création repart d'un formulaire vide. */
export const oublierPreRemplissage = () => { enAttente = null; };
