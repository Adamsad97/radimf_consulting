"use server";

import { refresh } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";

/** `form` contient le fichier (« file ») et, pour une pièce demandée, son identifiant (« requestedDocumentId »). */
export async function sendMyDocument(caseFileId: string, form: FormData): Promise<string | null> {
  const result = await callApi("POST", `/my-case-files/${encodeURIComponent(caseFileId)}/documents`, form);
  // Relu aussi après un refus : l'agent a pu enregistrer la pièce ou clôturer le dossier entre-temps.
  refresh();
  return toActionResult(result, {
    404: "Ce document n'est plus demandé.",
    409: "Ce document a déjà été reçu, ou cette démarche est terminée.",
    413: "Ce fichier est trop lourd.",
    415: "Ce format de fichier n'est pas accepté.",
  }).error;
}
