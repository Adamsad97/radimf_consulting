/** Étapes d'un parcours : faites, en cours, à venir. `currentStep` commence à 1. */
export default function StepIndicator({ steps, currentStep, label }: { steps: string[]; currentStep: number; label: string }) {
  return (
    <ol className="steps" aria-label={label}>
      {steps.map((stepName, index) => {
        const isCurrent = index + 1 === currentStep;
        return (
          <li key={stepName} className={isCurrent ? "step step-current" : index + 1 < currentStep ? "step" : "step step-todo"}
            aria-current={isCurrent ? "step" : undefined}>
            {index + 1}. {stepName}
          </li>
        );
      })}
    </ol>
  );
}
