"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { answerSurveyByLink } from "@/app/actions/surveys";
import SurveyForm from "@/components/satisfaction/SurveyForm";
import Message from "@/components/ui/Message";
import { formatDay } from "@/lib/format-date-time";
import { surveySubjects, type Survey, type SurveyQuestion } from "@/lib/surveys";

/** Questionnaire ouvert par le lien reçu par e-mail : aucune connexion nécessaire. */
export default function SurveyByLink({ token, survey, questions }: { token: string; survey: Survey; questions: SurveyQuestion[] }) {
  const router = useRouter();
  const [isAnswered, setIsAnswered] = useState(false);

  if (isAnswered) return <Message type="succes">Merci pour votre avis ! Il nous aide à améliorer notre accompagnement.</Message>;
  return (
    <div className="booking">
      <h2>{surveySubjects[survey.subject]} : {survey.label}</h2>
      <p className="hint">Le {formatDay(survey.day)}{survey.agentName && `, avec ${survey.agentName}`}</p>
      {/* Fermer sans répondre : retour à l'accueil ; le lien reste valable pour répondre plus tard. */}
      <SurveyForm questions={questions} onClose={() => router.push("/")}
        onAnswer={async (submittedSurvey) => {
          const error = await answerSurveyByLink(token, submittedSurvey);
          if (error === null) setIsAnswered(true);
          return error;
        }} />
    </div>
  );
}
