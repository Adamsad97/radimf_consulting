import type { CSSProperties, ReactNode } from "react";
import { formatTimeSlot } from "@/lib/format-date-time";
import { nombre } from "@/lib/texte";
import type { WorkshopSession } from "@/lib/workshops";

const monthFormat = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "Europe/Paris" });

/** Une session d'atelier : pastille de date, titre, horaires, lieu, animateur et jauge des places. `children` : état et actions. */
export default function SessionCard({ session, children }: { session: WorkshopSession; children?: ReactNode }) {
  const { title, day, location, facilitatorName, capacity, isCancelled, registeredCount, waitingCount } = session;
  const remainingPlaces = capacity - registeredCount;
  return (
    <li className={isCancelled ? "workshop workshop-cancelled" : "workshop"}>
      <span className="workshop-date" aria-hidden="true">
        <span className="workshop-day">{Number(day.slice(8))}</span>
        {monthFormat.format(new Date(`${day}T12:00:00Z`))}
      </span>
      <div className="workshop-infos">
        <h3 className="workshop-title">{title}</h3>
        <p className="workshop-details">{formatTimeSlot(session)} · {location}</p>
        <p className="workshop-details">Animé par {facilitatorName}</p>
        {!isCancelled && (
          <p className="workshop-places">
            <span className="workshop-gauge">
              <span className="workshop-gauge-filled" style={{ "--part": `${(registeredCount / capacity) * 100}%` } as CSSProperties} />
            </span>
            {remainingPlaces > 0 ? `${nombre(remainingPlaces, "place restante", "places restantes")} sur ${capacity}` : "Complet"}
            {waitingCount > 0 && ` · ${waitingCount} en liste d'attente`}
          </p>
        )}
      </div>
      {children && <div className="workshop-actions">{children}</div>}
    </li>
  );
}
