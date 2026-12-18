/** Outils pour les documents déposés (formats, doublons, taille, aperçu). */

import { formatsPossibles, lireDocumentsAcceptes } from "@/lib/documents-acceptes";

// Formats et taille maximale définis par l'administrateur (Paramétrage › Documents acceptés).
const reglages = lireDocumentsAcceptes();
const formats = formatsPossibles.filter((format) => reglages.formats.includes(format.id));
const TYPES_ACCEPTES = formats.flatMap((format) => format.types);
const EXTENSIONS_ACCEPTEES = formats.flatMap((format) => format.extensions);

/** Taille maximale d'un fichier, en octets. */
const TAILLE_MAX_OCTETS = reglages.tailleMaxMo * 1024 * 1024;

/** Valeur de l'attribut « accept » du champ de fichier. */
export const ACCEPT_FICHIERS = [...EXTENSIONS_ACCEPTEES, ...TYPES_ACCEPTES].join(",");

/** « PDF, JPG, PNG · 10 Mo maximum par fichier » (rappel affiché près des champs de fichier). */
export const RAPPEL_FICHIERS = `Formats acceptés : ${formats.map((format) => format.libelle).join(", ")} · ${reglages.tailleMaxMo} Mo maximum par fichier.`;

/** Document affichable dans l'aperçu : nom, adresse, image ou non. */
export type DocumentAffiche = { nom: string; url: string; estImage: boolean };

/** Un document ajouté, avec son adresse locale pour l'aperçu. */
export type DocumentLocal = DocumentAffiche & { cle: string; fichier: File };

/** Document déjà enregistré (pièce d'un dossier…), à partir de son adresse. */
export const documentEnLigne = (nom: string, url: string): DocumentAffiche =>
  ({ nom, url, estImage: /\.(png|jpe?g|webp|gif|heic)$/i.test(url) });

function estAccepte(fichier: File): boolean {
  const nom = fichier.name.toLowerCase();
  return (
    TYPES_ACCEPTES.includes(fichier.type) ||
    EXTENSIONS_ACCEPTEES.some((extension) => nom.endsWith(extension))
  );
}

/** Raison du refus d'un fichier (format refusé ou trop lourd), ou null s'il est accepté. */
export function erreurFichier(fichier: File): string | null {
  if (!estAccepte(fichier)) return `« ${fichier.name} » : format non accepté`;
  if (fichier.size > TAILLE_MAX_OCTETS) return `« ${fichier.name} » est trop lourd (${formatTaille(fichier.size)})`;
  return null;
}

/** Message de refus : les raisons, puis le rappel des règles une seule fois. */
export function messageRefus(raisons: string[]): string {
  return `${raisons.join(" · ")}. ${RAPPEL_FICHIERS}`;
}

/** Deux fichiers de même nom et même taille sont considérés comme identiques. */
function cleDe(fichier: File): string {
  return `${fichier.name}-${fichier.size}`;
}

function estImage(fichier: File): boolean {
  return fichier.type.startsWith("image/") || /\.(jpe?g|png)$/i.test(fichier.name);
}

/** Crée un document local (avec une adresse temporaire pour l'aperçu). */
export function versDocumentLocal(fichier: File): DocumentLocal {
  return {
    cle: cleDe(fichier),
    nom: fichier.name,
    fichier,
    url: URL.createObjectURL(fichier),
    estImage: estImage(fichier),
  };
}

export function formatTaille(octets: number): string {
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}
