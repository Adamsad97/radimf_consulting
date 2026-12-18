import type { CSSProperties } from "react";

export type Point = { libelle: string; valeur: number; courant?: boolean };

/**
 * Histogramme d'une seule série (ex. rendez-vous par semaine).
 * La période en cours est mise en avant et sa valeur écrite ; les autres valeurs s'affichent au survol.
 * Hauteur dépendant de la donnée : seule propriété fixée en ligne (--part).
 */
export default function Histogramme({ description, points }: { description: string; points: Point[] }) {
  const max = Math.max(1, ...points.map((point) => point.valeur));
  const resume = points.map((point) => `${point.libelle} : ${point.valeur}`).join(", ");

  return (
    <figure className="histogramme" role="img" aria-label={`${description}. ${resume}`}>
      <div className="histogramme-zone">
        {points.map((point) => (
          <div key={point.libelle} className={point.courant ? "histogramme-colonne histogramme-courant" : "histogramme-colonne"} title={`${point.libelle} : ${point.valeur}`}>
            <span className="histogramme-valeur">{point.valeur}</span>
            <span className="histogramme-barre" style={{ "--part": `${(point.valeur / max) * 100}%` } as CSSProperties} />
          </div>
        ))}
      </div>
      <div className="histogramme-axe" aria-hidden="true">
        {points.map((point) => (
          <span key={point.libelle} className={point.courant ? "histogramme-libelle-courant" : undefined}>
            {point.libelle}
          </span>
        ))}
      </div>
    </figure>
  );
}
