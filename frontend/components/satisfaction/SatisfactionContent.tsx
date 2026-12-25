import SatisfactionOverview from "@/components/satisfaction/SatisfactionOverview";
import type { SurveyMessage } from "@/components/satisfaction/SurveySendingDialog";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { SurveyQuestion, SurveySending, SurveyWorkshop } from "@/lib/surveys";

/** Réglages de l'enquête, réservés à l'administrateur : à placer dans <Suspense>. */
export default async function SatisfactionContent() {
  const [questions, sending, workshops, messages] = await Promise.all([
    callApi<{ value: { questions: SurveyQuestion[] } }>("GET", "/settings/survey-questions"),
    callApi<{ value: SurveySending }>("GET", "/settings/survey-sending"),
    callApi<SurveyWorkshop[]>("GET", "/survey-invitations/workshops"),
    callApi<(SurveyMessage & { key: string })[]>("GET", "/message-templates"),
  ]);
  for (const result of [questions, sending, workshops, messages])
    if (!result.isSuccess) return <ApiFailureMessage failure={result} signInPath="/connexion-pro" />;
  const message = messages.isSuccess && messages.data.find(({ key }) => key === "satisfaction-survey");
  return questions.isSuccess && sending.isSuccess && workshops.isSuccess && message &&
    <SatisfactionOverview questions={questions.data.value.questions} sending={sending.data.value} workshops={workshops.data} message={message} />;
}
