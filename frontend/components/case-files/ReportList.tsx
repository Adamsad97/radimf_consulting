import Vide from "@/components/ui/Vide";
import type { CaseFileEntry } from "@/lib/case-files";
import { formatDate } from "@/lib/format-date-time";

/** Comptes rendus du suivi, dépliables (élément <details> natif). */
export default function ReportList({ reports }: { reports: Omit<CaseFileEntry, "author">[] }) {
  if (reports.length === 0) return <Vide>Aucun compte rendu pour le moment.</Vide>;
  return (
    <div className="reports">
      {reports.map(({ id, title, text, createdAt }) => (
        <details key={id} className="report">
          <summary>
            <span className="report-title">{title}</span>
            <span className="report-date">{formatDate(createdAt)}</span>
          </summary>
          <p>{text}</p>
        </details>
      ))}
    </div>
  );
}
