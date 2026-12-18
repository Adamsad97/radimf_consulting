/** En-tête d'un tableau de bord : titre à gauche, date du jour à droite. */
export default function EnteteTableau({ titre, date }: { titre: string; date: string }) {
  return (
    <div className="entete-tableau">
      <h2 className="entete-tableau-titre">{titre}</h2>
      <p className="entete-tableau-date">{date}</p>
    </div>
  );
}
