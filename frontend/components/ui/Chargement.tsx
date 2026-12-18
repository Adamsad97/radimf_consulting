/** Contenu en cours de chargement : lignes qui scintillent, annoncées aux lecteurs d'écran. */
export default function Chargement() {
  return (
    <div className="chargement" role="status">
      <span className="texte-masque">Chargement…</span>
      <span className="chargement-titre" aria-hidden="true" />
      {[1, 2, 3].map((ligne) => <span key={ligne} className="chargement-ligne" aria-hidden="true" />)}
    </div>
  );
}
