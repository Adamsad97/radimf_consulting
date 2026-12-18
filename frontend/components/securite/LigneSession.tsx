import type { ReactNode } from "react";
import { dateHeureLisible } from "@/lib/dates";
import type { SessionActive } from "@/lib/sessions-actives";

type Props = { session: SessionActive; titulaire?: string; /** Appareil de la personne qui regarde la page. */ actuelle: boolean; children?: ReactNode };

/** Un appareil connecté : appareil et navigateur, lieu approximatif, ouverture et dernière activité ; `children` : actions. */
export default function LigneSession({ session, titulaire, actuelle, children }: Props) {
  return (
    <li className="demande">
      <span className="file-infos">
        <span className="file-name">{titulaire ? `${titulaire} · ` : ""}{session.appareil} · {session.navigateur}</span>
        <span className="file-meta">{session.lieu} (lieu approximatif) · connecté depuis le {dateHeureLisible(session.ouverteLe)}</span>
        <span className="file-meta">Dernière activité le {dateHeureLisible(session.derniereActivite)}</span>
      </span>
      {actuelle ? <span className="pill">Cet appareil</span> : children}
    </li>
  );
}
