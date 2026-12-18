import { cheminEngrenage } from "@/components/maintenance/engrenage";

/**
 * Illustration de la page de maintenance : un ordinateur portable qui flotte,
 * un engrenage qui tourne à l'écran et derrière lui, des orbites lumineuses.
 * Purement décorative.
 */
export default function IllustrationOrdinateur() {
  return (
    <svg className="maintenance-illustration" viewBox="20 0 530 390" aria-hidden="true" focusable="false">
      <defs>
        <filter id="lueur-maintenance" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" result="flou" />
          <feMerge>
            <feMergeNode in="flou" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="halo-maintenance" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <linearGradient id="engrenage-maintenance" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e2bf95" />
          <stop offset="1" stopColor="#8b6a42" />
        </linearGradient>
        <linearGradient id="ecran-maintenance" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#24503f" />
          <stop offset="1" stopColor="#0f271f" />
        </linearGradient>
        <linearGradient id="coque-maintenance" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9ede9" />
          <stop offset="1" stopColor="#9fb0a6" />
        </linearGradient>
      </defs>

      {/* Halo lumineux derrière l'ordinateur */}
      <ellipse className="halo" cx="290" cy="200" rx="190" ry="120" filter="url(#halo-maintenance)" />

      {/* Orbite arrière */}
      <g className="orbite-groupe">
        <ellipse className="orbite orbite-fond" cx="280" cy="250" rx="250" ry="92" transform="rotate(-14 280 250)" />
        <ellipse className="orbite orbite-trait" cx="280" cy="250" rx="250" ry="92" transform="rotate(-14 280 250)" strokeDasharray="120 480" strokeLinecap="round" filter="url(#lueur-maintenance)" />
      </g>

      {/* Grand engrenage derrière l'écran */}
      <path className="engrenage-grand" d={cheminEngrenage(380, 118, 108, 12)} fill="url(#engrenage-maintenance)" fillRule="evenodd" />

      {/* Ordinateur */}
      <g className="ordinateur">
        <rect className="ecran-cadre" x="128" y="96" width="290" height="190" rx="12" />
        <rect x="140" y="108" width="266" height="166" rx="5" fill="url(#ecran-maintenance)" />
        <path className="engrenage-ecran" d={cheminEngrenage(273, 172, 30, 9)} fillRule="evenodd" filter="url(#lueur-maintenance)" />
        <rect className="ecran-piste" x="203" y="228" width="140" height="8" rx="4" />
        <rect className="ecran-barre" x="203" y="228" width="140" height="8" rx="4" />
        <path fill="url(#coque-maintenance)" d="M96 290 H450 L492 318 Q494 326 486 326 H60 Q52 326 54 318 Z" />
        <path className="clavier" strokeLinecap="round" d="M132 298 H414 M124 306 H422 M116 314 H430" />
        <rect className="pave" x="236" y="318" width="74" height="5" rx="2.5" />
      </g>

      {/* Orbite avant */}
      <g className="orbite-groupe">
        <ellipse className="orbite orbite-fond" cx="280" cy="300" rx="215" ry="62" transform="rotate(8 280 300)" />
        <circle className="etincelle" cx="78" cy="318" r="3.5" />
        <circle className="etincelle etincelle-decalee" cx="488" cy="262" r="2.5" />
        <ellipse className="orbite orbite-trait orbite-avant" cx="280" cy="300" rx="215" ry="62" transform="rotate(8 280 300)" strokeDasharray="90 510" strokeLinecap="round" filter="url(#lueur-maintenance)" />
      </g>
    </svg>
  );
}
