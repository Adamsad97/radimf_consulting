import { completeStep } from "@/app/actions/case-files";
import StepTimeline from "@/components/case-files/StepTimeline";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import Pictogramme from "@/components/icones/Pictogramme";
import Section from "@/components/ui/Section";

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
      <StepTimeline steps={steps} currentStepAction={isEditable && (missingDocumentCount > 0 ? (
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
      ))} />
    </Section>
  );
}
