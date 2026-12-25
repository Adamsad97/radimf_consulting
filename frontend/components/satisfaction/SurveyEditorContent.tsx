import SurveyEditor from "@/components/satisfaction/SurveyEditor";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { SurveyQuestion } from "@/lib/surveys";

/** Questions actuelles de l'enquête : à placer dans <Suspense>. */
export default async function SurveyEditorContent() {
  const setting = await callApi<{ value: { questions: SurveyQuestion[] } }>("GET", "/settings/survey-questions");
  return setting.isSuccess ? <SurveyEditor questions={setting.data.value.questions} /> : <ApiFailureMessage failure={setting} signInPath="/connexion-pro" />;
}
