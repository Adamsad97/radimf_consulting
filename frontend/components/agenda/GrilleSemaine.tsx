import type { CSSProperties } from "react";
import CarteRdvAgenda from "@/components/agenda/CarteRdvAgenda";
import { enteteJour, jourCourt, joursAffiches, rdvsDuJour, type RdvAgent } from "@/lib/agenda";
import { versDateIso } from "@/lib/dates";

type Props = {
  lundi: Date;
  aujourdhui: string; // AAAA-MM-JJ
  rdvs: RdvAgent[];
  onOuvrir: (rdv: RdvAgent) => void;
};

/**
 * Grille de la semaine : une colonne par jour d'ouverture (week-end compris s'il est ouvert)
 * ou portant un rendez-vous, séparées par de fins filets. Seul le nombre de colonnes est fixé en ligne.
 */
export default function GrilleSemaine({ lundi, aujourdhui, rdvs, onOuvrir }: Props) {
  const jours = joursAffiches(lundi, rdvs);
  return (
    <div className="agenda-grille" style={{ "--colonnes": `repeat(${jours.length}, minmax(0, 1fr))` } as CSSProperties}>
      {jours.map((jour) => {
        const estAujourdhui = versDateIso(jour) === aujourdhui;
        const duJour = rdvsDuJour(rdvs, jour);
        const { jourSemaine, numero } = enteteJour(jour);
        return (
          <section key={jour.getTime()} className={estAujourdhui ? "agenda-jour agenda-jour-aujourdhui" : "agenda-jour"}
            aria-label={`${jourCourt(jour)}${estAujourdhui ? " (aujourd'hui)" : ""}`}>
            <h3 className="agenda-jour-entete">
              <span className="agenda-jour-nom">{jourSemaine}</span>
              <span className="agenda-jour-numero">{numero}</span>
            </h3>
            <div className="agenda-jour-contenu">
              {duJour.length > 0 ? (
                <ul className="agenda-liste">
                  {duJour.map((rdv) => (
                    <CarteRdvAgenda key={rdv.id} rdv={rdv} onOuvrir={() => onOuvrir(rdv)} />
                  ))}
                </ul>
              ) : (
                <p className="agenda-vide">Aucun rendez-vous</p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
