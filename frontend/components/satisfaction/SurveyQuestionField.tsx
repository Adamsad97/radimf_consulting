"use client";

import { useId } from "react";
import StarIcon from "@/components/satisfaction/StarIcon";
import { describeAnswer, type SurveyAnswer, type SurveyQuestion } from "@/lib/surveys";

type Props = { question: SurveyQuestion; answer: SurveyAnswer | undefined; onChange: (answer: SurveyAnswer) => void };

const RATINGS = [1, 2, 3, 4, 5];

/** Une question de l'enquête, selon son type : étoiles, choix unique, oui / non ou réponse écrite. */
export default function SurveyQuestionField({ question, answer, onChange }: Props) {
  const fieldId = useId();
  const { text, type, isRequired } = question;
  const label = <>{text}{isRequired ? <span className="required" aria-hidden="true">*</span> : " (facultatif)"}</>;

  if (type === "text") {
    return (
      <div className="field">
        <label htmlFor={fieldId}>{label}</label>
        <textarea id={fieldId} rows={3} maxLength={500} value={String(answer ?? "")} onChange={(event) => onChange(event.target.value)} />
      </div>
    );
  }

  const options: SurveyAnswer[] = type === "yes_no" ? [true, false] : question.options;
  return (
    <fieldset className={type === "rating" ? "survey-question star-rating" : "survey-question permissions"}>
      <legend className="recherche-label">{label}</legend>
      {type === "rating"
        ? RATINGS.map((rating) => (
            <label key={rating} className="star">
              <input type="radio" name={fieldId} checked={answer === rating} className="texte-masque" onChange={() => onChange(rating)} />
              <StarIcon isFilled={typeof answer === "number" && rating <= answer} />
              <span className="texte-masque">{rating} sur 5</span>
            </label>
          ))
        : options.map((option) => (
            <div key={String(option)} className="field-check permission">
              <input id={`${fieldId}-${option}`} type="radio" name={fieldId} checked={answer === option} onChange={() => onChange(option)} />
              <label htmlFor={`${fieldId}-${option}`}>{describeAnswer(option)}</label>
            </div>
          ))}
    </fieldset>
  );
}
