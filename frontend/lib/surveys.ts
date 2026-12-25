import type { DateOrder } from "@/components/ui/DateSortButton";

/** Questionnaire de satisfaction : questions réglées par l'administrateur, réponses anonymes pour l'équipe. */
export const questionTypes = {
  rating: "Note de 1 à 5 (étoiles)",
  choice: "Choix unique (options à définir)",
  yes_no: "Oui / Non",
  text: "Réponse écrite",
};
export type QuestionType = keyof typeof questionTypes;
export type SurveyQuestion = { id: string; text: string; type: QuestionType; options: string[]; isRequired: boolean };
export type SurveyAnswer = number | string | boolean;
export type SurveyAnswers = Record<string, SurveyAnswer>;

export const surveySubjects = { appointment: "Rendez-vous", workshop: "Atelier" };
export type SurveySubject = keyof typeof surveySubjects;
/** Questionnaire à remplir : ce qui est évalué. */
export type Survey = { id: string; subject: SurveySubject; label: string; day: string; agentName: string | null };
export type SubmittedSurvey = { answers: SurveyAnswers; isPublicationAccepted: boolean; signature: string };

export type SurveySending = { isSentAfterAppointment: boolean; isSentAfterWorkshop: boolean };
/** Atelier dont des personnes présentes n'ont pas encore reçu le questionnaire. */
export type SurveyWorkshop = { id: string; title: string; day: string; recipientCount: number };
export type SurveyTarget = { workshopSessionId: string } | { beneficiaryId: string };

export type SurveyQuestionResult = { id: string; answerCount: number; average: number | null; counts: { answer: SurveyAnswer; count: number }[] };
export type SurveyResults = { responseCount: number; averageRating: number | null; lowRatingCount: number; questions: SurveyQuestionResult[] };
export type SurveyComment = Omit<Survey, "day"> & { answeredOn: string; questionId: string; questionText: string; rating: number | null; comment: string };
export type SurveyCommentPage = { comments: SurveyComment[]; totalCount: number };

/** Texte vide : pas de filtre. */
export type SubjectFilter = SurveySubject | "";
export type SurveyResultFilters = { search: string; page: number; subject: SubjectFilter };
export const ratingLevels = { "": "Toutes les notes", low: "Notes basses (1 ou 2)", good: "Bonnes notes (4 ou 5)" };
export type SurveyCommentFilters = SurveyResultFilters & { ratingLevel: keyof typeof ratingLevels; order: DateOrder };
export const COMMENTS_PER_PAGE = 5;
export const HIGHEST_LOW_RATING = 2;

export const describeAnswer = (answer: SurveyAnswer) => (typeof answer === "boolean" ? (answer ? "Oui" : "Non") : String(answer));

/** Erreur d'une question : intitulé, et au moins deux options distinctes pour un choix unique. */
export function findQuestionError({ text, type, options }: SurveyQuestion): string | null {
  if (!text) return "Écrivez la question.";
  if (type !== "choice") return null;
  if (options.length < 2) return "Indiquez au moins deux options (une par ligne).";
  if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) return "Deux options sont identiques.";
  return null;
}
