import { isPreviewable } from "@/lib/accepted-documents";

/** Fichier choisi, pas encore envoyé, avec son adresse locale pour l'aperçu (à libérer ensuite). */
export type DocumentDraft = { key: string; file: File; name: string; url: string; isImage: boolean; isPreviewable: boolean };

/** Deux fichiers de même nom et de même taille sont considérés comme identiques. */
export const getDraftKey = ({ name, size }: File) => `${name}-${size}`;

export const createDraft = (file: File): DocumentDraft => ({
  key: getDraftKey(file), file, name: file.name, url: URL.createObjectURL(file),
  isImage: file.type.startsWith("image/"), isPreviewable: isPreviewable(file.type),
});

/** Formulaire attendu par l'API ; sans pièce demandée, le fichier est un document complémentaire. */
export function createDocumentForm(file: File, requestedDocumentId?: string): FormData {
  const form = new FormData();
  if (requestedDocumentId) form.append("requestedDocumentId", requestedDocumentId);
  form.append("file", file);
  return form;
}
