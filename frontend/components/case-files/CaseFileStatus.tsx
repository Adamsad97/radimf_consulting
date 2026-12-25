import type { CaseFileSummary } from "@/lib/case-files";

/** Étiquette d'un dossier : en cours, clôturé, ou archivé (son contenu a été supprimé). */
export default function CaseFileStatus({ caseFile: { closedAt, archivedAt } }: { caseFile: Pick<CaseFileSummary, "closedAt" | "archivedAt"> }) {
  return <span className={closedAt ? "pill pill-neutre" : "pill"}>{archivedAt ? "Archivé" : closedAt ? "Clôturé" : "En cours"}</span>;
}
