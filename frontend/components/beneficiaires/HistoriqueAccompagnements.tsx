import Vide from "@/components/ui/Vide";
import type { EvenementHistorique } from "@/lib/fiche-beneficiaire";

/** Historique des accompagnements, du plus récent au plus ancien. */
export default function HistoriqueAccompagnements({ evenements }: { evenements: EvenementHistorique[] }) {
  if (evenements.length === 0) return <Vide>Aucun accompagnement pour le moment.</Vide>;
  return (
    <ol className="frise">
      {evenements.map((evenement) => (
        <li key={evenement.date + evenement.libelle} className="frise-etape frise-faite">
          <span className="frise-titre">{evenement.libelle}</span>
          <span className="frise-meta">
            {evenement.date}
            {evenement.agent !== "—" && ` · ${evenement.agent}`}
          </span>
        </li>
      ))}
    </ol>
  );
}
