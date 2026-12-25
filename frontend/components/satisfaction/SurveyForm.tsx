"use client";

import { useId, useState, type FormEvent } from "react";
import SurveyQuestionField from "@/components/satisfaction/SurveyQuestionField";
import Message from "@/components/ui/Message";
import type { SubmittedSurvey, SurveyAnswers, SurveyQuestion } from "@/lib/surveys";

type Props = {
  questions: SurveyQuestion[];
  /** Renvoie l'erreur à afficher, ou null. */
  onAnswer: (survey: SubmittedSurvey) => Promise<string | null>;
  /** Fermer sans répondre : le questionnaire reste proposé (on peut y revenir plus tard). */
  onClose: () => void;
};

/** Enquête de satisfaction : les questions définies par l'administrateur. Réponse anonyme pour l'équipe ; on peut fermer sans répondre. */
export default function SurveyForm({ questions, onAnswer, onClose }: Props) {
  const publicationId = useId();
  const signatureId = useId();
  const [answers, setAnswers] = useState<SurveyAnswers>({});
  const [isPublicationAccepted, setIsPublicationAccepted] = useState(false);
  const [signature, setSignature] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  // Témoignage : la première réponse écrite, publiée seulement avec l'accord de la personne et la décision de l'administrateur.
  const commentQuestion = questions.find(({ type }) => type === "text");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const givenAnswers = Object.fromEntries(Object.entries(answers).filter(([, answer]) => String(answer).trim() !== ""));
    const missingQuestions = questions.filter(({ id, isRequired }) => isRequired && givenAnswers[id] === undefined);
    if (missingQuestions.length > 0) return setError(`Répondez aux questions obligatoires : ${missingQuestions.map(({ text }) => `« ${text} »`).join(", ")}.`);
    if (isPublicationAccepted && commentQuestion && givenAnswers[commentQuestion.id] === undefined) {
      return setError("Écrivez un commentaire pour qu'il puisse être publié, ou décochez la case de publication.");
    }
    setIsSending(true);
    setError(await onAnswer({ answers: givenAnswers, isPublicationAccepted, signature: signature.trim() }));
    setIsSending(false);
  }

  return (
    <form onSubmit={send} noValidate>
      {questions.map((question) => (
        <SurveyQuestionField key={question.id} question={question} answer={answers[question.id]}
          onChange={(answer) => { setAnswers({ ...answers, [question.id]: answer }); setError(null); }} />
      ))}
      {commentQuestion && (
        <div className="field-check">
          <input id={publicationId} type="checkbox" checked={isPublicationAccepted} onChange={(event) => { setIsPublicationAccepted(event.target.checked); setError(null); }} />
          <label htmlFor={publicationId}>J&apos;accepte que mon commentaire soit publié sur le site comme témoignage, si l&apos;équipe le retient</label>
        </div>
      )}
      {isPublicationAccepted && (
        <div className="field">
          <label htmlFor={signatureId}>Nom affiché sous le témoignage (facultatif)</label>
          <input id={signatureId} maxLength={40} placeholder="Ex. : Aminata, ou A. D. Sans nom : « Un bénéficiaire »" value={signature}
            onChange={(event) => setSignature(event.target.value)} />
        </div>
      )}
      <p className="champ-aide">Votre réponse est anonyme : l&apos;équipe voit votre avis, pas votre nom.</p>
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Fermer sans répondre</button>
        <button type="submit" className="btn" disabled={isSending}>Envoyer mon avis</button>
      </div>
    </form>
  );
}
