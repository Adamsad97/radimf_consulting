/**
 * Documents acceptés : taille maximale et formats, définis par l'administrateur.
 * Appliqués partout où l'on envoie un fichier (dépôt de pièce, lien sécurisé,
 * messagerie, réception à l'agence). Données fictives tant que le back-end n'est pas branché.
 */

export type IdFormat = "pdf" | "jpg" | "png" | "heic" | "word";

/** Formats possibles : nom affiché, types MIME et extensions reconnus. */
export const formatsPossibles: { id: IdFormat; libelle: string; detail: string; types: string[]; extensions: string[] }[] = [
  { id: "pdf", libelle: "PDF", detail: "documents scannés, formulaires", types: ["application/pdf"], extensions: [".pdf"] },
  { id: "jpg", libelle: "JPG", detail: "photos", types: ["image/jpeg"], extensions: [".jpg", ".jpeg"] },
  { id: "png", libelle: "PNG", detail: "captures d'écran, images", types: ["image/png"], extensions: [".png"] },
  { id: "heic", libelle: "HEIC", detail: "photos prises avec un iPhone", types: ["image/heic", "image/heif"], extensions: [".heic", ".heif"] },
  {
    id: "word",
    libelle: "Word",
    detail: "fichiers .doc et .docx",
    types: ["application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    extensions: [".doc", ".docx"],
  },
];

export type DocumentsAcceptes = {
  /** Taille maximale d'un fichier, en Mo. */
  tailleMaxMo: number;
  formats: IdFormat[];
};

/** Bornes de la taille maximale réglable (en Mo). */
export const BORNES_TAILLE_MO = { min: 1, max: 50 };

const reglages: DocumentsAcceptes = {
  tailleMaxMo: 10,
  formats: ["pdf", "jpg", "png"],
};

export function lireDocumentsAcceptes(): DocumentsAcceptes {
  // TODO : récupérer les réglages via l'API.
  return reglages;
}
