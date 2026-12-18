import Vide from "@/components/ui/Vide";
import type { Dossier } from "@/lib/mes-dossiers";

/** Comptes rendus du suivi, dépliables (élément <details> natif). */
export default function ComptesRendus({
  comptesRendus,
}: {
  comptesRendus: Dossier["comptesRendus"];
}) {
  if (comptesRendus.length === 0) return <Vide>Aucun compte rendu pour le moment.</Vide>;
  return (
    <div className="comptes-rendus">
      {comptesRendus.map((compteRendu) => (
        <details key={compteRendu.date + compteRendu.titre} className="compte-rendu">
          <summary>
            <span className="compte-rendu-titre">{compteRendu.titre}</span>
            <span className="compte-rendu-date">{compteRendu.date}</span>
          </summary>
          <p>{compteRendu.contenu}</p>
        </details>
      ))}
    </div>
  );
}
