import { completeStep } from "@/app/actions/case-files";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import Pictogramme from "@/components/icones/Pictogramme";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";
import { formatDate } from "@/lib/format-date-time";

/**
 * Étapes de l'accompagnement, définies par l'administrateur selon le type de dossier.
 * L'étape en cours se valide quand toutes ses pièces sont vérifiées ; la suivante commence alors.
 */
export default function StepSection({ caseFile: { id, steps, requestedDocuments }, isEditable, feedback }: CaseFileSectionProps) {
  const currentStepIndex = steps.findIndex(({ isCurrent }) => isCurrent);
  const missingDocumentCount = requestedDocuments.filter(({ stepId, status }) => stepId === steps[currentStepIndex]?.id && status !== "verified").length;

  function complete() {
    const nextStep = steps[currentStepIndex + 1];
    return feedback.run(() => completeStep(id, steps[currentStepIndex].id),
      `Étape « ${steps[currentStepIndex].title} » validée.${nextStep ? ` Le dossier passe à l'étape : ${nextStep.title}.` : " Toutes les étapes sont terminées."}`);
  }

  return (
    <Section titre="Étapes de l'accompagnement" aide="Visibles par le bénéficiaire. Une étape se valide quand toutes ses pièces sont vérifiées.">
      {steps.length === 0 && <Vide>Aucune étape pour ce dossier.</Vide>}
      <ol className="frise">
        {steps.map(({ id: stepId, title, completedAt, isCurrent }) => (
          <li key={stepId} className={`frise-etape frise-${completedAt ? "faite" : isCurrent ? "en-cours" : "a-venir"}`}>
            <span className="frise-titre">{title}</span>
            <span className="frise-meta">{completedAt ? `Terminée · ${formatDate(completedAt)}` : isCurrent ? "En cours" : "À venir"}</span>
            {isEditable && isCurrent && (missingDocumentCount > 0 ? (
              <span className="step-blocked" role="status">
                {missingDocumentCount === 1
                  ? "1 pièce reste à recevoir ou à vérifier avant de valider cette étape."
                  : `${missingDocumentCount} pièces restent à recevoir ou à vérifier avant de valider cette étape.`}
              </span>
            ) : (
              <button type="button" className="file-action step-action" disabled={feedback.isRunning} onClick={complete}>
                <Pictogramme nom="coche" className="icon" />
                Valider cette étape
              </button>
            ))}
          </li>
        ))}
      </ol>
    </Section>
  );
}
