import { openApiDocument } from "@/lib/api-client";

/** Fichier d'un dossier : l'API vérifie que l'agent connecté peut le lire. */
export async function GET(_request: Request, { params }: RouteContext<"/espace-pro/dossiers/[caseFileId]/documents/[documentId]">) {
  const { caseFileId, documentId } = await params;
  return openApiDocument(`/case-files/${encodeURIComponent(caseFileId)}/documents/${encodeURIComponent(documentId)}/content`);
}
