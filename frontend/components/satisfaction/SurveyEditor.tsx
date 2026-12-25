"use client";

import { useId, useState } from "react";
import { updateSurveyQuestions } from "@/app/actions/surveys";
import IconeChevron from "@/components/icones/IconeChevron";
import QuestionDialog from "@/components/satisfaction/QuestionDialog";
import SurveyQuestionField from "@/components/satisfaction/SurveyQuestionField";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import Fenetre from "@/components/ui/Fenetre";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import Vide from "@/components/ui/Vide";
import { questionTypes, type SurveyAnswers, type SurveyQuestion } from "@/lib/surveys";
import { deplacerElement, nombre } from "@/lib/texte";

/**
 * Questionnaire de l'enquête (administrateur) : ajouter, modifier, ordonner, retirer des questions ; aperçu tel que le voit
 * le bénéficiaire. Les bénéficiaires reçoivent exactement ces questions, dans cet ordre.
 */
export default function SurveyEditor({ questions }: { questions: SurveyQuestion[] }) {
  const previewTitleId = useId();
  const [editedQuestion, setEditedQuestion] = useState<SurveyQuestion | "new" | null>(null);
  // Aperçu utilisable (on peut cliquer les réponses pour essayer), rien n'est enregistré.
  const [previewAnswers, setPreviewAnswers] = useState<SurveyAnswers | null>(null);
  const feedback = useActionFeedback();
  const closePreview = () => setPreviewAnswers(null);
  const move = (index: number, direction: -1 | 1) =>
    feedback.run(() => updateSurveyQuestions(deplacerElement(questions, index, direction)), "L'ordre des questions a été modifié.");

  return (
    <>
      {feedback.message}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setEditedQuestion("new")}>+ Ajouter une question</button>
        <button type="button" className="btn btn-outline" onClick={() => setPreviewAnswers({})} disabled={questions.length === 0}>Aperçu</button>
      </div>
      <p className="hint">{nombre(questions.length, "question envoyée", "questions envoyées")} aux bénéficiaires, dans cet ordre.</p>

      {questions.length > 0 ? (
        <ol className="demandes">
          {questions.map((question, index) => (
            <li key={question.id} className="demande">
              <span className="participant-rank">{index + 1}</span>
              <span className="file-infos">
                <span className="file-name">{question.text}</span>
                <span className="file-meta">
                  {questionTypes[question.type]}{question.type === "choice" && ` : ${question.options.join(" / ")}`} · {question.isRequired ? "obligatoire" : "facultative"}
                </span>
              </span>
              <span className="piece-actions">
                <button type="button" className="file-action" disabled={index === 0 || feedback.isRunning} aria-label={`Monter la question ${index + 1}`}
                  onClick={() => move(index, -1)}><IconeChevron sens="haut" className="icon" /></button>
                <button type="button" className="file-action" disabled={index === questions.length - 1 || feedback.isRunning} aria-label={`Descendre la question ${index + 1}`}
                  onClick={() => move(index, 1)}><IconeChevron sens="bas" className="icon" /></button>
                <button type="button" className="file-action" onClick={() => setEditedQuestion(question)}>Modifier</button>
                <BoutonRetirer description={`la question « ${question.text} »`} consequence="Elle ne sera plus posée. Les réponses déjà reçues sont gardées."
                  onClick={() => feedback.run(() => updateSurveyQuestions(questions.filter(({ id }) => id !== question.id)), "La question a été retirée.")} />
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <Vide>Aucune question : ajoutez-en au moins une pour pouvoir envoyer l&apos;enquête.</Vide>
      )}

      <QuestionDialog question={editedQuestion} onClose={() => setEditedQuestion(null)}
        onSave={async (question) => {
          const isNew = editedQuestion === "new";
          const error = await updateSurveyQuestions(isNew ? [...questions, question] : questions.map((existing) => (existing.id === question.id ? question : existing)));
          if (error !== null) return error;
          feedback.showSuccess(isNew ? "La question a été ajoutée à la fin du questionnaire." : "La question a été modifiée.");
          setEditedQuestion(null);
          return null;
        }} />

      <Fenetre ouvert={previewAnswers !== null} onFermer={closePreview} titreId={previewTitleId} className="modal modal-large">
        <h2 id={previewTitleId}>Aperçu : ce que voit le bénéficiaire</h2>
        {questions.map((question) => (
          <SurveyQuestionField key={question.id} question={question} answer={previewAnswers?.[question.id]}
            onChange={(answer) => setPreviewAnswers({ ...previewAnswers, [question.id]: answer })} />
        ))}
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={closePreview}>Fermer</button>
        </div>
      </Fenetre>
    </>
  );
}
