import { openApiDocument } from "@/lib/api-client";

/** Document remis par l'agence : l'API vérifie qu'il est destiné à la personne connectée. */
export async function GET(_request: Request, { params }: RouteContext<"/espace-beneficiaire/documents/[documentId]">) {
  return openApiDocument(`/my-documents/${encodeURIComponent((await params).documentId)}/content`);
}
