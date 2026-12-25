/** Règles d'envoi d'un fichier, réglées par l'administrateur (`GET /public-settings`). L'API les vérifie à nouveau, sur le contenu du fichier. */
export type DocumentFormat = "pdf" | "jpg" | "png" | "heic" | "word";
export type AcceptedDocuments = { maximumSizeInMegabytes: number; formats: DocumentFormat[] };

const documentFormats: Record<DocumentFormat, { label: string; extensions: string[] }> = {
  pdf: { label: "PDF", extensions: [".pdf"] },
  jpg: { label: "JPG", extensions: [".jpg", ".jpeg"] },
  png: { label: "PNG", extensions: [".png"] },
  heic: { label: "HEIC", extensions: [".heic", ".heif"] },
  word: { label: "Word", extensions: [".doc", ".docx"] },
};

/** Valeur de l'attribut « accept » d'un champ de fichier. */
export const getAcceptedExtensions = ({ formats }: AcceptedDocuments) => formats.flatMap((format) => documentFormats[format].extensions).join(",");

/** « Formats acceptés : PDF, JPG, PNG · 10 Mo maximum par fichier. ». */
export const describeAcceptedDocuments = ({ formats, maximumSizeInMegabytes }: AcceptedDocuments) =>
  `Formats acceptés : ${formats.map((format) => documentFormats[format].label).join(", ")} · ${maximumSizeInMegabytes} Mo maximum par fichier.`;

/** Raison du refus d'un fichier, suivie des règles, ou null s'il est accepté. */
export function getFileError(file: File, rules: AcceptedDocuments): string | null {
  const isAccepted = getAcceptedExtensions(rules).split(",").some((extension) => file.name.toLowerCase().endsWith(extension));
  if (!isAccepted) return `« ${file.name} » : format non accepté. ${describeAcceptedDocuments(rules)}`;
  if (file.size > rules.maximumSizeInMegabytes * 1024 * 1024) return `« ${file.name} » est trop lourd. ${describeAcceptedDocuments(rules)}`;
  return null;
}

/** Formats que le navigateur sait afficher ; les autres (Word, HEIC) se téléchargent. */
export const isPreviewable = (mediaType: string) => ["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(mediaType);

/** « 340 Ko », « 2,4 Mo ». */
export const formatFileSize = (sizeInBytes: number) => sizeInBytes < 1024 * 1024
  ? `${Math.max(1, Math.round(sizeInBytes / 1024))} Ko`
  : `${(sizeInBytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
