import Link from "next/link";
import { etapeActuelle, type Dossier } from "@/lib/mes-dossiers";

/** Carte d'un dossier dans la liste « Mes démarches ». */
export default function CarteDossier({ dossier }: { dossier: Dossier }) {
  const enCours = dossier.statut === "en-cours";
  return (
    <li>
      <Link href={`/espace-beneficiaire/mes-demarches/${dossier.id}`} className="dossier">
        <span className="dossier-titre">{dossier.titre}</span>
        <span className="dossier-meta">
          Dossier {dossier.reference} · ouvert le {dossier.ouverture}
        </span>
        <span className="dossier-meta">
          {enCours ? "Étape en cours" : "Dernière étape"} : {etapeActuelle(dossier)}
        </span>
        <span className={enCours ? "pill" : "pill pill-neutre"}>
          {enCours ? "En cours" : "Clôturé"}
        </span>
      </Link>
    </li>
  );
}
