/** Le chemin suivi avec RADIMF (coordonnées du dessin) et ses quatre étapes, placées sur le tracé. */
const TRACE = "M15 205 C40 205 55 180 80 175 C115 168 130 150 170 140 C210 130 225 112 260 105 C295 98 315 72 345 60";

const etapes = [
  {
    nom: "Comprendre", x: 80, y: 175,
    // Document et loupe : comprendre les démarches.
    icone: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><circle cx="11.5" cy="14.5" r="2.5" /><path d="m13.3 16.3 2 2" /></>,
  },
  {
    nom: "Orienter", x: 170, y: 140,
    // Boussole : trouver le bon interlocuteur.
    icone: <><circle cx="12" cy="12" r="10" /><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z" /></>,
  },
  {
    nom: "Accompagner", x: 260, y: 105,
    // Deux personnes côte à côte.
    icone: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
  },
  {
    nom: "Relier", x: 345, y: 60,
    // Réseau : relier la personne aux services et aux institutions.
    icone: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></>,
  },
];

/**
 * Illustration du bandeau d'accueil : un point lumineux parcourt le chemin ; à chaque étape,
 * la pastille s'anime et le mot de la légende s'allume (même boucle de 8 s, voir home.css).
 */
export default function CheminRadimf() {
  return (
    <figure className="chemin-radimf" aria-label="Le chemin RADIMF : comprendre, orienter, accompagner, relier">
      <svg className="chemin-scene" viewBox="0 20 375 210" aria-hidden="true" focusable="false">
        <circle className="chemin-decor chemin-decor-creme" cx="70" cy="70" r="46" />
        <circle className="chemin-decor chemin-decor-sable" cx="300" cy="175" r="38" />

        <path id="trace-radimf" className="chemin-route" d={TRACE} />
        <path className="chemin-pointilles" d={TRACE} strokeDasharray="2 9" strokeLinecap="round" />

        <g className="chemin-voyageur">
          <circle r="10" className="chemin-voyageur-halo" />
          <circle r="5" className="chemin-voyageur-point" />
          {/* Sous les pastilles : il passe derrière chaque étape. Mouvement le long du tracé : 80 % du temps pour le parcourir, puis une courte pause. */}
          <animateMotion dur="8s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.8;1" calcMode="linear">
            <mpath href="#trace-radimf" />
          </animateMotion>
        </g>

        <g className="chemin-etapes">
          {etapes.map((etape) => (
            <g key={etape.nom} className="chemin-etape" transform={`translate(${etape.x} ${etape.y})`}>
              <circle className="chemin-onde" r="21" />
              <g className="chemin-pastille">
                <circle r="21" />
                <g className="chemin-icone" transform="translate(-10 -10) scale(0.833)" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  {etape.icone}
                </g>
              </g>
            </g>
          ))}
        </g>
      </svg>

      <figcaption>
        <ol className="chemin-legende">
          {etapes.map((etape) => (
            <li key={etape.nom}>{etape.nom}</li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
