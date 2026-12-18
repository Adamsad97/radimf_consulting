import type { CSSProperties, ReactNode } from "react";
import { enAttente, placesRestantes, quandSession, type SessionAtelier } from "@/lib/ateliers";
import { depuisDateIso } from "@/lib/dates";
import { nombre } from "@/lib/texte";

const formatMois = new Intl.DateTimeFormat("fr-FR", { month: "short" });

/** Une session d'atelier : pastille de date, titre, horaires, lieu, animateur et jauge des places. `children` : état et actions. */
export default function CarteSession({ session, children }: { session: SessionAtelier; children?: ReactNode }) {
  const jour = depuisDateIso(session.date);
  const restantes = placesRestantes(session);
  const attente = enAttente(session).length;
  const remplissage = Math.min(1, session.participants.length / session.places);
  return (
    <li className={session.annulee ? "atelier atelier-annule" : "atelier"}>
      <span className="atelier-date" aria-hidden="true">
        <span className="atelier-jour">{jour.getDate()}</span>
        {formatMois.format(jour)}
      </span>
      <div className="atelier-infos">
        <h3 className="atelier-titre">{session.titre}</h3>
        <p className="atelier-meta">
          {quandSession(session)} · {session.lieu}
        </p>
        <p className="atelier-meta">Animé par {session.animateur}</p>
        {!session.annulee && (
          <p className="atelier-places">
            <span className="atelier-jauge">
              <span className="atelier-jauge-remplie" style={{ "--part": `${remplissage * 100}%` } as CSSProperties} />
            </span>
            {restantes > 0 ? `${nombre(restantes, "place restante", "places restantes")} sur ${session.places}` : "Complet"}
            {attente > 0 && ` · ${attente} en liste d'attente`}
          </p>
        )}
      </div>
      {children && <div className="atelier-actions">{children}</div>}
    </li>
  );
}
