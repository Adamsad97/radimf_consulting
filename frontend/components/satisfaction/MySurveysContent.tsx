import MySurveys from "@/components/satisfaction/MySurveys";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { Survey, SurveyQuestion } from "@/lib/surveys";

/** Avis attendus du bénéficiaire connecté : à placer dans <Suspense>. */
export default async function MySurveysContent() {
  const result = await callApi<{ surveys: Survey[]; questions: SurveyQuestion[] }>("GET", "/my-surveys");
  return result.isSuccess ? <MySurveys {...result.data} /> : <ApiFailureMessage failure={result} signInPath="/connexion" />;
}
