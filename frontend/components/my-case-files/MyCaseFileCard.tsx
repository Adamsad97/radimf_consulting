import Link from "next/link";
import CaseFileStatus from "@/components/case-files/CaseFileStatus";
import { formatDate } from "@/lib/format-date-time";
import type { MyCaseFile } from "@/lib/my-case-files";

/** Carte d'un dossier dans la liste « Mes démarches ». */
export default function MyCaseFileCard({ caseFile }: { caseFile: MyCaseFile }) {
  const { closedAt } = caseFile;
  const currentStep = caseFile.steps.find(({ isCurrent }) => isCurrent);
  return (
    <li>
      <Link href={`/espace-beneficiaire/mes-demarches/${caseFile.id}`} className="case-file-card">
        <span className="case-file-title">{caseFile.title}</span>
        <span className="case-file-details">
          Dossier {caseFile.reference} · ouvert le {formatDate(caseFile.openedAt)}
        </span>
        <span className="case-file-details">
          {closedAt ? `Clôturé le ${formatDate(closedAt)}` : currentStep ? `Étape en cours : ${currentStep.title}` : "Toutes les étapes sont terminées"}
        </span>
        <CaseFileStatus caseFile={caseFile} />
      </Link>
    </li>
  );
}
