"use server";

import { refresh } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";
import {
  COMMENTS_PER_PAGE, type SubmittedSurvey, type SurveyCommentFilters, type SurveyCommentPage, type SurveyQuestion, type SurveyResultFilters, type SurveyResults,
  type SurveySending, type SurveyTarget,
} from "@/lib/surveys";

/** Questionnaire de satisfaction. L'API ne garde aucun lien entre une réponse et son auteur. */
const answerErrorTexts = {
  400: "Le questionnaire vient peut-être de changer : rechargez la page, puis réessayez.",
  404: "Ce questionnaire n'est plus disponible : vous y avez peut-être déjà répondu.",
};

export async function answerMySurvey(surveyId: string, survey: SubmittedSurvey) {
  const result = await callApi("POST", `/my-surveys/${encodeURIComponent(surveyId)}/answer`, survey);
  if (result.isSuccess) refresh();
  return toActionResult(result, answerErrorTexts).error;
}

/** Sans compte, par le lien reçu par e-mail. */
export const answerSurveyByLink = async (token: string, survey: SubmittedSurvey) =>
  toActionResult(await callApi("POST", "/survey-links/answer", { ...survey, token }), answerErrorTexts).error;

/** Administrateur. */
export async function sendSurvey(target: SurveyTarget) {
  const result = await callApi<{ recipientCount: number }>("POST", "/survey-invitations", target);
  refresh();
  return toActionResult(result, {
    404: "Cette personne ou cet atelier n'existe plus.",
    409: "Rien n'a été envoyé : le questionnaire est vide, ou il n'y a personne à qui l'envoyer (déjà reçu, ou sans adresse e-mail).",
  });
}

export async function updateSurveyQuestions(questions: SurveyQuestion[]) {
  const result = await callApi("PUT", "/settings/survey-questions", { questions });
  refresh();
  return toActionResult(result, { 400: "Question refusée : vérifiez son texte et ses options (30 questions au plus)." }).error;
}

export async function updateSurveySending(sending: SurveySending) {
  const result = await callApi("PUT", "/settings/survey-sending", sending);
  refresh();
  return toActionResult(result).error;
}

export const fetchSurveyResults = async ({ subject }: SurveyResultFilters) =>
  toActionResult(await callApi<SurveyResults>("GET", `/survey-results?${new URLSearchParams({ subject })}`));

export const fetchSurveyComments = async ({ subject, ratingLevel, order, page }: SurveyCommentFilters) =>
  toActionResult(await callApi<SurveyCommentPage>("GET",
    `/survey-comments?${new URLSearchParams({ subject, ratingLevel, order, page: String(page), pageSize: String(COMMENTS_PER_PAGE) })}`));
