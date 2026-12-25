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
      <Link href={`/espace-pro/dossiers/${caseFile.id}`} className="dossier">
        <span className="conversation-haut">
          <span className="dossier-titre">{caseFile.title}</span>
          {access === "invited" && <span className="pill pill-a-faire">Avis demandé</span>}
          {access === "substitute" && <span className="pill pill-neutre">Suppléance</span>}
          {access !== "invited" && documentToVerifyCount > 0 && (
            <span className="pill pill-a-faire">{nombre(documentToVerifyCount, "pièce")} à vérifier</span>
          )}
        </span>
        <span className="dossier-meta">
          {caseFile.reference} · {getFullName(caseFile.beneficiary)} · ouvert le {formatDate(caseFile.openedAt)}
        </span>
        {access === "invited" && <span className="dossier-meta">Suivi par {getFullName(agent)}</span>}
        {access === "substitute" && <span className="dossier-meta">Repris pendant la suspension de {getFullName(agent)}</span>}
        <span className="dossier-meta">
          {closedAt ? `Clôturé le ${formatDate(closedAt)}` : currentStepTitle ? `Étape en cours : ${currentStepTitle}` : "Toutes les étapes sont terminées"}
        </span>
      </Link>
    </li>
  );
}
