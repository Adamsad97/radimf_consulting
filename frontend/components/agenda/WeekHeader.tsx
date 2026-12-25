import Link from "next/link";
import { shiftDay } from "@/lib/calendar";
import { formatWeek } from "@/lib/format-date-time";

type Props = {
  monday: string;
  /** Lundi de la semaine en cours. */
  currentMonday: string;
  /** null pendant la lecture de la semaine. */
  appointmentCount: number | null;
  /** Liens « Mes disponibilités » et « Programmer » (espace agent uniquement). */
  hasAgentLinks: boolean;
  onChange: (monday: string) => void;
};

/** Barre d'outils de l'agenda : semaine affichée, navigation groupée, actions. */
export default function WeekHeader({ monday, currentMonday, appointmentCount, hasAgentLinks, onChange }: Props) {
  return (
    <div className="agenda-header">
      <div className="agenda-period">
        <p className="agenda-title" aria-live="polite">{formatWeek(monday, shiftDay(monday, 6))}</p>
        <span className="hint">{appointmentCount === null ? "Chargement…" : `${appointmentCount} rendez-vous cette semaine`}</span>
      </div>
      <div className="agenda-tools">
        <div className="agenda-pagination" role="group" aria-label="Changer de semaine">
          <button type="button" className="agenda-pagination-button" aria-label="Semaine précédente" onClick={() => onChange(shiftDay(monday, -7))}>
            ‹
          </button>
          <button type="button" className="agenda-pagination-button agenda-pagination-center" onClick={() => onChange(currentMonday)}>
            Aujourd&apos;hui
          </button>
          <button type="button" className="agenda-pagination-button" aria-label="Semaine suivante" onClick={() => onChange(shiftDay(monday, 7))}>
            ›
          </button>
        </div>
        {hasAgentLinks && (
          <>
            <Link href="/espace-pro/agendas/disponibilites" className="agenda-action">
              Mes disponibilités
            </Link>
            <Link href="/espace-pro/agendas/programmer" className="agenda-action agenda-action-primary">
              + Programmer un rendez-vous
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
