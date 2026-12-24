import type { ReactNode } from "react";
import { formatDateTime } from "@/lib/format-date-time";
import { getBrowserLabel, getDeviceLabel, type OpenSession } from "@/lib/open-sessions";

type Props = { session: OpenSession; accountName?: string; /** Actions, sauf pour l'appareil de la personne qui regarde la page. */ children: ReactNode };

/** Un appareil connecté : appareil et navigateur, ouverture et dernière activité. */
export default function SessionRow({ session, accountName, children }: Props) {
  return (
    <li className="demande">
      <span className="file-infos">
        <span className="file-name">{accountName ? `${accountName} · ` : ""}{getDeviceLabel(session)} · {getBrowserLabel(session)}</span>
        <span className="file-meta">Connecté depuis le {formatDateTime(session.createdAt)}</span>
        <span className="file-meta">Dernière activité le {formatDateTime(session.lastActiveAt)}</span>
      </span>
      {session.isCurrent ? <span className="pill">Cet appareil</span> : children}
    </li>
  );
}
