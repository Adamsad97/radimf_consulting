import Link from "next/link";
import { enSuppleance, nomAgentDossier, piecesAVerifier, type DossierAgent } from "@/lib/dossiers-agent";
import { etapeActuelle } from "@/lib/mes-dossiers";

/** Carte d'un dossier dans la liste de l'agent (avec son responsable s'il s'agit d'un dossier partagé). */
export default function CarteDossierAgent({ dossier, responsable }: { dossier: DossierAgent; responsable?: string }) {
  const aVerifier = piecesAVerifier(dossier);
  return (
    <li>
      <Link href={`/espace-pro/dossiers/${dossier.reference}`} className="dossier">
        <span className="conversation-haut">
          <span className="dossier-titre">{dossier.titre}</span>
          {responsable && <span className="pill pill-a-faire">Avis demandé</span>}
          {enSuppleance(dossier) && <span className="pill pill-neutre">Suppléance</span>}
          {!responsable && aVerifier > 0 && (
            <span className="pill pill-a-faire">
              {aVerifier} pièce{aVerifier > 1 ? "s" : ""} à vérifier
            </span>
          )}
        </span>
        <span className="dossier-meta">
          {dossier.reference} · {dossier.beneficiaireNom} · ouvert le {dossier.ouverture}
        </span>
        {responsable && <span className="dossier-meta">Suivi par {responsable}</span>}
        {enSuppleance(dossier) && <span className="dossier-meta">Repris pendant la suspension de {nomAgentDossier(dossier.agentId)}</span>}
        <span className="dossier-meta">
          {dossier.statut === "en-cours" ? "Étape en cours" : "Dernière étape"} :{" "}
          {etapeActuelle(dossier)}
        </span>
      </Link>
    </li>
  );
}
