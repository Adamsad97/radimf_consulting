import type { ReactNode } from "react";
import Vide from "@/components/ui/Vide";
import type { CaseFileStep } from "@/lib/case-files";
import { formatDate } from "@/lib/format-date-time";

/** Étapes de l'accompagnement (faites, en cours, à venir). `currentStepAction` : placé sous l'étape en cours. */
export default function StepTimeline({ steps, currentStepAction }: { steps: CaseFileStep[]; currentStepAction?: ReactNode }) {
  if (steps.length === 0) return <Vide>Aucune étape pour ce dossier.</Vide>;
  return (
    <ol className="timeline">
      {steps.map(({ id, title, completedAt, isCurrent }) => (
        <li key={id} className={`timeline-step timeline-${completedAt ? "done" : isCurrent ? "current" : "upcoming"}`} aria-current={isCurrent ? "step" : undefined}>
          <span className="timeline-title">{title}</span>
          <span className="timeline-details">{completedAt ? `Terminée · ${formatDate(completedAt)}` : isCurrent ? "En cours" : "À venir"}</span>
          {isCurrent && currentStepAction}
        </li>
      ))}
    </ol>
  );
}
