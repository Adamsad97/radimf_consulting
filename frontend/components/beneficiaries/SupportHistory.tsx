import Vide from "@/components/ui/Vide";
import type { SupportEvent } from "@/lib/beneficiaries";
import { formatDay } from "@/lib/format-date-time";

/** Historique des accompagnements, du plus récent au plus ancien. */
export default function SupportHistory({ events }: { events: SupportEvent[] }) {
  if (events.length === 0) return <Vide>Aucun accompagnement pour le moment.</Vide>;
  return (
    <ol className="frise">
      {events.map(({ occurredAt, label, agentName }, index) => (
        <li key={`${occurredAt}-${index}`} className="frise-etape frise-faite">
          <span className="frise-titre">{label}</span>
          <span className="frise-meta">
            {formatDay(occurredAt.slice(0, 10))}
            {agentName && ` · ${agentName}`}
          </span>
        </li>
      ))}
    </ol>
  );
}
