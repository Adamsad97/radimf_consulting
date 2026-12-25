import { openApiDocument } from "@/lib/api-client";

/** Fichier joint à un message par l'agence : l'API vérifie que la conversation est accessible. */
export async function GET(_request: Request, { params }: RouteContext<"/espace-beneficiaire/messagerie/[conversationId]/messages/[messageId]">) {
  const { conversationId, messageId } = await params;
  return openApiDocument(`/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/attachment`);
}
