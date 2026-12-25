"use client";

import { useId, useState } from "react";
import { answerMySurvey } from "@/app/actions/surveys";
import SurveyForm from "@/components/satisfaction/SurveyForm";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { formatDay } from "@/lib/format-date-time";
import { surveySubjects, type Survey, type SurveyQuestion } from "@/lib/surveys";

const getTitle = ({ subject, label }: Survey) => `${surveySubjects[subject]} : ${label}`;

/** Espace bénéficiaire : rendez-vous et ateliers à évaluer (une minute chacun). */
export default function MySurveys({ surveys, questions }: { surveys: Survey[]; questions: SurveyQuestion[] }) {
  const titleId = useId();
  const [openedSurvey, setOpenedSurvey] = useState<Survey | null>(null);
  const [isThanked, setIsThanked] = useState(false);

  return (
    <>
      {isThanked && <Message type="succes">Merci pour votre avis ! Il nous aide à améliorer notre accompagnement.</Message>}
      {surveys.length > 0 ? (
        <ul className="demandes">
          {surveys.map((survey) => (
            <li key={survey.id} className="demande">
              <span className="file-infos">
                <span className="file-name">{getTitle(survey)}</span>
                <span className="file-meta">Le {formatDay(survey.day)}{survey.agentName && `, avec ${survey.agentName}`}</span>
              </span>
              <button type="button" className="btn" onClick={() => { setOpenedSurvey(survey); setIsThanked(false); }}>Donner mon avis</button>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun avis à donner pour le moment.</Vide>
      )}
      <Fenetre ouvert={openedSurvey !== null} onFermer={() => setOpenedSurvey(null)} titreId={titleId}>
        {openedSurvey && (
          <>
            <h2 id={titleId}>{getTitle(openedSurvey)}</h2>
            <SurveyForm questions={questions} onClose={() => setOpenedSurvey(null)}
              onAnswer={async (submittedSurvey) => {
                const error = await answerMySurvey(openedSurvey.id, submittedSurvey);
                if (error === null) { setOpenedSurvey(null); setIsThanked(true); }
                return error;
              }} />
          </>
        )}
      </Fenetre>
    </>
  );
}
