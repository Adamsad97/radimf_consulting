import Link from "next/link";
import type { CaseFileSummary } from "@/lib/case-files";
import { formatDate } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";
import { nombre } from "@/lib/texte";

/** Carte d'un dossier dans la liste de l'agent (avec son responsable s'il s'agit du dossier d'un collègue). */
export default function CaseFileCard({ caseFile }: { caseFile: CaseFileSummary }) {
  const { access, agent, closedAt, currentStepTitle, documentToVerifyCount } = caseFile;
  return (
    <li>
      <Link href={`/espace-pro/dossiers/${caseFile.id}`} className="case-file-card">
        <span className="conversation-head">
          <span className="case-file-title">{caseFile.title}</span>
          {access === "invited" && <span className="pill pill-a-faire">Avis demandé</span>}
          {access === "substitute" && <span className="pill pill-neutre">Suppléance</span>}
          {access !== "invited" && documentToVerifyCount > 0 && (
            <span className="pill pill-a-faire">{nombre(documentToVerifyCount, "pièce")} à vérifier</span>
          )}
        </span>
        <span className="case-file-details">
          {caseFile.reference} · {getFullName(caseFile.beneficiary)} · ouvert le {formatDate(caseFile.openedAt)}
        </span>
        {access === "invited" && <span className="case-file-details">Suivi par {getFullName(agent)}</span>}
        {access === "substitute" && <span className="case-file-details">Repris pendant la suspension de {getFullName(agent)}</span>}
        <span className="case-file-details">
          {closedAt ? `Clôturé le ${formatDate(closedAt)}` : currentStepTitle ? `Étape en cours : ${currentStepTitle}` : "Toutes les étapes sont terminées"}
        </span>
      </Link>
    </li>
  );
}
