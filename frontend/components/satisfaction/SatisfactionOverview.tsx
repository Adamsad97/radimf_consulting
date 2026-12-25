"use client";

import Link from "next/link";
import { useState } from "react";
import { updateSurveySending } from "@/app/actions/surveys";
import SurveyCommentList from "@/components/satisfaction/SurveyCommentList";
import SurveyResultList from "@/components/satisfaction/SurveyResultList";
import SurveySendingDialog, { type SurveyMessage } from "@/components/satisfaction/SurveySendingDialog";
import Interrupteur from "@/components/ui/Interrupteur";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import type { SubjectFilter, SurveyQuestion, SurveySending, SurveyWorkshop } from "@/lib/surveys";
import { nombre } from "@/lib/texte";

const subjectTabs: Record<SubjectFilter, string> = { "": "Tous les avis", appointment: "Rendez-vous", workshop: "Ateliers" };

type Props = { questions: SurveyQuestion[]; sending: SurveySending; workshops: SurveyWorkshop[]; message: SurveyMessage };

/** Satisfaction (administration) : envoi de l'enquête, indicateurs, résultats question par question, réponses écrites anonymes. */
export default function SatisfactionOverview({ questions, sending, workshops, message }: Props) {
  const [subject, setSubject] = useState<SubjectFilter>("");
  const feedback = useActionFeedback();
  const changeSending = (changes: Partial<SurveySending>) =>
    feedback.run(() => updateSurveySending({ ...sending, ...changes }), `Envoi automatique ${Object.values(changes)[0] ? "activé" : "désactivé"}.`);

  return (
    <>
      {feedback.message}
      <h3>Envoi par e-mail</h3>
      <div className="booking-actions">
        <SurveySendingDialog workshops={workshops} message={message} onSent={feedback.showSuccess} />
        <Link href="/espace-admin/satisfaction/questionnaire" className="btn btn-outline">Modifier le questionnaire ({nombre(questions.length, "question")})</Link>
      </div>
      <h3 className="section-titre">Envoi automatique par e-mail</h3>
      <Interrupteur libelle="Après un rendez-vous effectué" detail="Un e-mail avec le lien de l'enquête part le lendemain." actif={sending.isSentAfterAppointment}
        desactive={feedback.isRunning} onChange={(isSentAfterAppointment) => changeSending({ isSentAfterAppointment })} />
      <Interrupteur libelle="Après un atelier suivi" detail="Envoyé aux personnes notées présentes." actif={sending.isSentAfterWorkshop}
        desactive={feedback.isRunning} onChange={(isSentAfterWorkshop) => changeSending({ isSentAfterWorkshop })} />

      <div className="onglets section-titre" role="tablist" aria-label="Avis sur">
        {(Object.entries(subjectTabs) as [SubjectFilter, string][]).map(([tab, label]) => (
          <button key={tab} type="button" role="tab" aria-selected={subject === tab}
            className={subject === tab ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => setSubject(tab)}>
            {label}
          </button>
        ))}
      </div>
      {/* `key` : chaque onglet repart de ses propres filtres. */}
      <SurveyResultList key={`results-${subject}`} subject={subject} questions={questions} />
      {questions.some(({ type }) => type === "text") && <SurveyCommentList key={`comments-${subject}`} subject={subject} questions={questions} />}
    </>
  );
}
