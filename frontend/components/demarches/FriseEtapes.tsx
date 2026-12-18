import type { Dossier, EtatEtape } from "@/lib/mes-dossiers";

const libelles: Record<EtatEtape, string> = {
  faite: "Terminée",
  "en-cours": "En cours",
  "a-venir": "À venir",
};

/** Frise des étapes de l'accompagnement (faites, en cours, à venir). */
export default function FriseEtapes({ etapes }: { etapes: Dossier["etapes"] }) {
  return (
    <ol className="frise">
      {etapes.map((etape) => (
        <li
          key={etape.titre}
          className={`frise-etape frise-${etape.etat}`}
          aria-current={etape.etat === "en-cours" ? "step" : undefined}
        >
          <span className="frise-titre">{etape.titre}</span>
          <span className="frise-meta">
            {libelles[etape.etat]}
            {etape.date && ` · ${etape.date}`}
          </span>
        </li>
      ))}
    </ol>
  );
}
