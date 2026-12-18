/** Hexagone de l'écrou (côtés plats en haut et en bas, pour entrer dans la mâchoire). */
const ecrou = Array.from({ length: 6 }, (_, Array) => {
  const angle = (Math.PI / 3) * Array;
  return `${(4 * Math.cos(angle)).toFixed(2)},${(4 * Math.sin(angle)).toFixed(2)}`;
}).join(" ");

/**
 * Clé plate qui serre un écrou : la clé tourne d'un sixième de tour avec l'écrou,
 * puis revient seule (l'écrou, hexagonal, paraît identique à chaque sixième de tour).
 * Les rotations se font autour de l'écrou, placé à l'origine du groupe déplacé.
 */
export default function CleAnimee() {
  return (
    <svg className="cle" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <mask id="forme-cle" maskUnits="userSpaceOnUse" x="-40" y="-20" width="60" height="40">
          <circle cx="0" cy="0" r="7.6" fill="white" />
          <rect x="-26" y="-3.1" width="22" height="6.2" rx="3.1" fill="white" />
          {/* Mâchoire ouverte et trou de suspension */}
          <rect x="-4.3" y="-3.55" width="14" height="7.1" rx="1" fill="black" />
          <circle cx="-22.5" cy="0" r="1.4" fill="black" />
        </mask>
      </defs>
      <g transform="translate(31 17)">
        <polygon className="cle-ecrou" points={ecrou} />
        <g className="cle-corps">
          <g transform="rotate(-45)">
            <rect className="cle-forme" x="-40" y="-20" width="60" height="40" mask="url(#forme-cle)" />
          </g>
        </g>
      </g>
    </svg>
  );
}
