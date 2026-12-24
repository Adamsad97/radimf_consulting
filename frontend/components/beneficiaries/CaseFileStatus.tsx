import type { CaseFileSummary } from "@/lib/beneficiaries";

/** Étiquette d'un dossier : en cours, clôturé, ou archivé (son contenu a été supprimé). */
export default function CaseFileStatus({ caseFile: { closedAt, archivedAt } }: { caseFile: CaseFileSummary }) {
  return <span className={closedAt ? "pill pill-neutre" : "pill"}>{archivedAt ? "Archivé" : closedAt ? "Clôturé" : "En cours"}</span>;
}
