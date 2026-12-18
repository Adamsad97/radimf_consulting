/** Outils de texte partagés. */

/** Minuscules sans accents, pour une recherche tolérante (« Aïcha » → « aicha »). */
export function normaliser(texte: string): string {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

/** « 1 pièce » / « 3 pièces ». */
export const nombre = (quantite: number, singulier: string, pluriel = `${singulier}s`) => `${quantite} ${quantite > 1 ? pluriel : singulier}`;

/** « Aïcha D. » → « AD » (pastille d'un auteur ou d'un agent). */
export const initiales = (nom: string) => nom.split(/\s+/).map((mot) => mot.charAt(0)).join("").slice(0, 2).toUpperCase();

/** « vendredi » → « Vendredi ». */
export const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

/** Échange un élément avec son voisin (sens -1 : vers le haut, 1 : vers le bas). */
export function deplacerElement<T>(liste: T[], index: number, sens: -1 | 1): T[] {
  const copie = [...liste];
  [copie[index], copie[index + sens]] = [copie[index + sens], copie[index]];
  return copie;
}

/** Termine une phrase par un seul point (« Karim M. » → « Karim M. », pas « Karim M.. »). */
export function finirPhrase(texte: string): string {
  return texte.endsWith(".") ? texte : `${texte}.`;
}

/** « 06 12 34 56 14 » → « •• •• •• •• 14 » : seuls les deux derniers chiffres restent visibles. */
export const telephoneMasque = (telephone: string) => telephone.replace(/\d(?=(?:\D*\d){2})/g, "•");

/** « de » devant un groupe nominal, avec la contraction : « le motif » → « du motif », « les pièces » → « des pièces », « la plage » → « de la plage ». */
export const precedeDe = (groupe: string) => groupe.replace(/^(le|les) /, (article) => (article === "le " ? "du " : "des ")).replace(/^(?!du |des )/, "de ");

/** Espaces insécables à l'intérieur des guillemets français : « » ne se retrouve jamais seul en début ou fin de ligne. */
export const guillemetsInsecables = (texte: string) => texte.replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»");
