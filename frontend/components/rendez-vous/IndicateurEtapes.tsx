/** Indicateur des étapes d'un parcours (étape en cours, faites, à venir). */
export default function IndicateurEtapes({
  etapes,
  actuelle,
  label,
}: {
  etapes: string[];
  /** Numéro de l'étape en cours (à partir de 1). */
  actuelle: number;
  label: string;
}) {
  return (
    <ol className="steps" aria-label={label}>
      {etapes.map((libelle, index) => {
        const numero = index + 1;
        const classe =
          numero === actuelle
            ? "step step-current"
            : numero < actuelle
              ? "step"
              : "step step-todo";
        return (
          <li
            key={libelle}
            className={classe}
            aria-current={numero === actuelle ? "step" : undefined}
          >
            {numero}. {libelle}
          </li>
        );
      })}
    </ol>
  );
}
