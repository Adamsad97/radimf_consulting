import Vide from "@/components/ui/Vide";
import type { Dossier } from "@/lib/mes-dossiers";

/** Observations communiquées par RADIMF, de la plus récente à la plus ancienne. */
export default function ObservationsDossier({ observations }: { observations: Dossier["observations"] }) {
  if (observations.length === 0) return <Vide>Aucune observation pour le moment.</Vide>;
  return (
    <ul className="observations">
      {observations.map((observation) => (
        <li key={observation.date + observation.texte} className="note">
          <span className="observation-date">{observation.date}</span>
          {observation.texte}
        </li>
      ))}
    </ul>
  );
}
