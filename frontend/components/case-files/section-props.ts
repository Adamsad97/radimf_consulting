import type { ActionFeedback } from "@/components/ui/useActionFeedback";
import type { CaseFile } from "@/lib/case-files";

/** Reçu par chaque section de la fiche d'un dossier. */
export type CaseFileSectionProps = {
  caseFile: CaseFile;
  /** Dossier en cours, ouvert par l'agent responsable ou son suppléant. */
  isEditable: boolean;
  /** Résultat des actions, affiché en haut du dossier. */
  feedback: ActionFeedback;
};
