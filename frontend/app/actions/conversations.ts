"use server";

import { toActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";
import type { CaseFilePage } from "@/lib/case-files";
import { CONVERSATIONS_PER_PAGE, type CaseFileChoice, type Conversation, type ConversationPage, type NewConversation, type WrittenNotification } from "@/lib/conversations";

/** Messagerie, des deux côtés : l'API sait qui est connecté, vérifie les accès et prévient l'autre partie. */
const errorTexts = { 404: "Cette conversation n'est plus accessible." };
const getConversationPath = (conversationId: string, ...parts: string[]) => `/conversations/${[conversationId, ...parts].map(encodeURIComponent).join("/")}`;

export const fetchConversations = async ({ page }: { search: string; page: number }) =>
  toActionResult(await callApi<ConversationPage>("GET", `/conversations?page=${Number(page)}&pageSize=${CONVERSATIONS_PER_PAGE}`));

/** Ouvrir une conversation marque ses messages comme lus. */
export async function openConversation(conversationId: string) {
  const conversation = await callApi<Conversation>("GET", getConversationPath(conversationId));
  if (conversation.isSuccess) await callApi("POST", getConversationPath(conversationId, "read"));
  return toActionResult(conversation, errorTexts);
}

export const startConversation = async (newConversation: NewConversation) =>
  toActionResult(await callApi<{ id: string }>("POST", "/conversations", newConversation), {
    404: "Cette personne, ou ce dossier, n'est plus accessible.",
    409: "Cette personne n'a pas de compte en ligne : elle ne pourrait pas lire votre message.",
  });

/** `form` : « text », et au choix « file » avec « caseFileId », le dossier qui reçoit le document d'un bénéficiaire. */
export const sendMessage = async (conversationId: string, form: FormData) =>
  toActionResult(await callApi("POST", getConversationPath(conversationId, "messages"), form), {
    ...errorTexts,
    409: "Cette démarche est terminée : elle ne peut plus recevoir de document.",
    413: "Ce fichier est trop lourd.",
    415: "Ce format de fichier n'est pas accepté.",
  }).error;

/** Dossiers en cours d'une personne, pour y rattacher une conversation (agent). */
export async function findOpenCaseFiles(beneficiaryId: string): Promise<CaseFileChoice[]> {
  const result = await callApi<CaseFilePage>("GET", `/case-files?tab=open&pageSize=20&beneficiaryId=${encodeURIComponent(beneficiaryId)}`);
  return result.isSuccess ? result.data.caseFiles.map(({ id, reference, title }) => ({ id, reference, title })) : [];
}

export const sendNotification = async (notification: WrittenNotification) =>
  toActionResult(await callApi("POST", "/notifications", notification), {
    404: "Cette personne n'est plus accessible.",
    409: "Cette personne n'a pas de compte en ligne et ne peut pas être jointe par e-mail.",
  }).error;
