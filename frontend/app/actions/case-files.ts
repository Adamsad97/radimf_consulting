"use server";

import { refresh } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { callApi, type ApiResult } from "@/lib/api-client";
import { getCaseFilesPath, type CaseFileFilters, type CaseFilePage, type CaseFileTab, type NewSharing, type NewTransfer } from "@/lib/case-files";

/** Dossiers : l'API vérifie les droits, prévient les personnes concernées et inscrit chaque action au journal. */
const OUTDATED_ERROR = "Le dossier a changé entre-temps : vérifiez son état, puis recommencez.";
const errorTexts = {
  403: "Votre compte ne permet pas cette action sur ce dossier.",
  404: "Ce dossier, ou cet élément du dossier, n'est plus accessible.",
  409: OUTDATED_ERROR,
  413: "Ce fichier est trop lourd.",
  415: "Ce format de fichier n'est pas accepté.",
};

const getCaseFilePath = (caseFileId: string, ...parts: string[]) => `/case-files/${[caseFileId, ...parts].map(encodeURIComponent).join("/")}`;

/** Message d'erreur, ou null. Le dossier affiché est relu, y compris après un refus : il n'était peut-être plus à jour. */
function finishChange(result: ApiResult<unknown>, conflictError = OUTDATED_ERROR): string | null {
  refresh();
  return toActionResult(result, { ...errorTexts, 409: conflictError }).error;
}

export const searchCaseFiles = async (filters: CaseFileFilters) => toActionResult(await callApi<CaseFilePage>("GET", getCaseFilesPath(filters)));
export const countCaseFiles = async () => toActionResult(await callApi<Record<CaseFileTab, number>>("GET", "/case-files/counts"));

export const completeStep = async (caseFileId: string, stepId: string) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "steps", stepId, "complete")), "Cette étape ne peut pas encore être validée : une pièce reste à recevoir ou à vérifier.");

export const requestDocuments = async (caseFileId: string, names: string[]) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "requested-documents"), { names }), "Ce document est déjà demandé pour cette étape.");
export const withdrawDocumentRequest = async (caseFileId: string, requestId: string) =>
  finishChange(await callApi("DELETE", getCaseFilePath(caseFileId, "requested-documents", requestId)), "Un document vient d'être reçu : la demande ne peut plus être retirée.");
export const verifyDocument = async (caseFileId: string, requestId: string) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "requested-documents", requestId, "verify")));
export const refuseDocument = async (caseFileId: string, requestId: string, reason: string) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "requested-documents", requestId, "refuse"), { reason }));

/** `form` contient le fichier, dans le champ « file ». `isReplacement` : mauvais fichier joint, tant que la pièce n'est pas vérifiée. */
export const saveAgencyCopy = async (caseFileId: string, requestId: string, isReplacement: boolean, form: FormData) =>
  finishChange(await callApi(isReplacement ? "PUT" : "POST", getCaseFilePath(caseFileId, "requested-documents", requestId, "agency-copy"), form));
export const provideDocument = async (caseFileId: string, form: FormData) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "provided-documents"), form));
export const withdrawProvidedDocument = async (caseFileId: string, documentId: string) =>
  finishChange(await callApi("DELETE", getCaseFilePath(caseFileId, "provided-documents", documentId)));

/** L'adresse du lien n'est donnée qu'à sa création : l'API n'en garde qu'une empreinte. */
export async function createUploadLink(caseFileId: string) {
  const result = await callApi<{ url: string; expiresAt: string }>("POST", getCaseFilePath(caseFileId, "upload-links"));
  refresh();
  return toActionResult(result, errorTexts);
}
export const revokeUploadLinks = async (caseFileId: string) => finishChange(await callApi("DELETE", getCaseFilePath(caseFileId, "upload-links")));

export const addFollowUpAction = async (caseFileId: string, day: string, action: string) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "follow-up-actions"), { day, action }));
export const markFollowUpAction = async (caseFileId: string, actionId: string, isDone: boolean) =>
  finishChange(await callApi("PUT", getCaseFilePath(caseFileId, "follow-up-actions", actionId), { isDone }));
export const addInternalNote = async (caseFileId: string, text: string) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "internal-notes"), { text }));
export const publishReport = async (caseFileId: string, title: string, text: string) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "reports"), { title, text }));
export const giveOpinion = async (caseFileId: string, text: string) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "opinions"), { text }), "Ce dossier n'est plus partagé.");

export const shareCaseFile = async (caseFileId: string, sharing: NewSharing) =>
  finishChange(await callApi("PUT", getCaseFilePath(caseFileId, "sharing"), sharing), "Le dossier est clôturé, ou l'un des agents choisis n'est plus en activité.");
export const dissociateBeneficiary = async (caseFileId: string, beneficiaryId: string) =>
  finishChange(await callApi("DELETE", getCaseFilePath(caseFileId, "associated-beneficiaries", beneficiaryId)));
export const closeCaseFile = async (caseFileId: string, text: string) =>
  finishChange(await callApi("POST", getCaseFilePath(caseFileId, "close"), { text }), "Ce dossier est déjà clôturé.");

/** Sans relire la page : l'agent qui transfère perd aussitôt l'accès au dossier, et l'écran le lui explique. */
export const transferCaseFile = async (caseFileId: string, transfer: NewTransfer) =>
  toActionResult(await callApi("POST", getCaseFilePath(caseFileId, "transfer"), transfer),
    { ...errorTexts, 409: "Le dossier est clôturé, ou cet agent ne peut plus le reprendre." }).error;
