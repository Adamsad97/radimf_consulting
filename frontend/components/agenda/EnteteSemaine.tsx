import Link from "next/link";
import { libelleSemaine } from "@/lib/agenda";

type Props = {
  lundi: Date;
  nombre: number;
  onPrecedente: () => void;
  onActuelle: () => void;
  onSuivante: () => void;
  /** Liens « Programmer » et « Mes disponibilités » (espace agent uniquement). */
  liensAgent?: boolean;
};

/** Barre d'outils de l'agenda : semaine affichée, navigation groupée, actions. */
export default function EnteteSemaine({ lundi, nombre, onPrecedente, onActuelle, onSuivante, liensAgent = true }: Props) {
  return (
    <div className="agenda-entete">
      <div className="agenda-periode">
        <p className="agenda-titre" aria-live="polite">
          {libelleSemaine(lundi)}
        </p>
        <span className="hint">{nombre} rendez-vous cette semaine</span>
      </div>
      <div className="agenda-outils">
        <div className="agenda-pagination" role="group" aria-label="Changer de semaine">
          <button type="button" className="agenda-pagination-bouton" aria-label="Semaine précédente" onClick={onPrecedente}>
            ‹
          </button>
          <button type="button" className="agenda-pagination-bouton agenda-pagination-centre" onClick={onActuelle}>
            Aujourd&apos;hui
          </button>
          <button type="button" className="agenda-pagination-bouton" aria-label="Semaine suivante" onClick={onSuivante}>
            ›
          </button>
        </div>
        {liensAgent && (
          <>
            <Link href="/espace-pro/agendas/disponibilites" className="agenda-action">
              Mes disponibilités
            </Link>
            <Link href="/espace-pro/agendas/programmer" className="agenda-action agenda-action-principale">
              + Programmer un rendez-vous
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
