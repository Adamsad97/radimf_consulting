"use server";

import { toActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";

/** Envoi par lien sécurisé, sans compte : un code reçu par e-mail donne une heure pour envoyer les documents. */
export type UploadAccess = { accessToken: string; requestedDocuments: { id: string; name: string }[] };

const errorTexts = {
  401: "Le délai d'une heure est dépassé : rechargez la page pour recevoir un nouveau code.",
  409: "Ce lien ne peut plus recevoir de document, ou cette pièce a déjà été reçue.",
  413: "Ce fichier est trop lourd.",
  415: "Ce format de fichier n'est pas accepté.",
};

export const sendLinkCode = async (token: string) =>
  toActionResult(await callApi("POST", "/upload-links/send-code", { token }), { 400: "Ce lien ne permet plus de recevoir de code. Contactez RADIMF pour en obtenir un nouveau." }).error;

export const verifyLinkCode = async (token: string, code: string) =>
  toActionResult(await callApi<UploadAccess>("POST", "/upload-links/verify-code", { token, code }), { 400: "Ce code est incorrect ou a expiré." });

/** `form` : voir sendMyDocument. */
export const sendLinkDocument = async (uploadAccessToken: string, form: FormData) =>
  toActionResult(await callApi("POST", "/upload-links/documents", form, { uploadAccessToken }), errorTexts).error;

/** Le lien ne sert qu'à un seul envoi : il cesse de fonctionner. */
export const finishLinkUpload = async (uploadAccessToken: string) =>
  toActionResult(await callApi("POST", "/upload-links/finish", undefined, { uploadAccessToken }), errorTexts).error;
