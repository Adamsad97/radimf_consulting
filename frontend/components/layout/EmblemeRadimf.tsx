/**
 * Emblème RADIMF : deux personnes qui avancent ensemble sur un chemin (« Le bon chemin ensemble »).
 * Couleurs de la charte écrites dans le dessin : il sert aussi aux icônes générées par next/og.
 * `rayon` : arrondi du fond (0 pour l'icône iPhone, que le système arrondit lui-même).
 */
export default function EmblemeRadimf({ className, taille, rayon = 16 }: { className?: string; taille?: number; rayon?: number }) {
  return (
    <svg className={className} width={taille} height={taille} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx={rayon} fill="#244b3c" />
      <path d="M11 52c12 0 15-9 24-11s17-8 18-27" fill="none" stroke="#d1a477" strokeWidth="6" strokeLinecap="round" />
      <circle cx="21" cy="21" r="5" fill="#f3ede3" />
      <path d="M13 37.5a8 8 0 0 1 16 0z" fill="#f3ede3" />
      <circle cx="34.5" cy="19" r="4.2" fill="#d1a477" />
      <path d="M28 33.5a6.5 6.5 0 0 1 13 0z" fill="#d1a477" />
    </svg>
  );
}
