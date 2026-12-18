"use client";

import { useState } from "react";
import {
  casesDuMois,
  comparerMois,
  creneauxDuJour,
  estReservable,
  joursDeLaSemaine,
  jourLong,
  libelleMois,
  moisDe,
  moisSuivant,
  type Mois,
  type Periode,
  type SourceCreneaux,
} from "@/lib/rendez-vous";

type Props = {
  /** Durée de la consultation, en minutes. */
  duree: number;
  /** Période réservable (calculée par le parent au moment d'un clic). */
  periode: Periode;
  jour: Date | null;
  heure: string | null;
  onJour: (jour: Date) => void;
  onHeure: (heure: string) => void;
  /** Créneaux d'un agent précis (par défaut : disponibilités générales). */
  creneaux?: SourceCreneaux;
};

/**
 * Calendrier mensuel + créneaux du jour choisi.
 * Utilisé par la prise de rendez-vous et par la modification d'un rendez-vous.
 */
export default function ChoixCreneau({
  duree,
  periode,
  jour,
  heure,
  onJour,
  onHeure,
  creneaux,
}: Props) {
  const creneauxDe = creneaux ?? ((date: Date) => creneauxDuJour(date, duree));
  const [moisAffiche, setMoisAffiche] = useState<Mois>(() =>
    moisDe(jour ?? periode.debut),
  );

  return (
    <div className="picker">
      {/* Calendrier mensuel */}
      <div className="calendar">
        <div className="calendar-head">
          <button
            type="button"
            className="calendar-nav"
            aria-label="Mois précédent"
            disabled={comparerMois(moisAffiche, moisDe(periode.debut)) <= 0}
            onClick={() => setMoisAffiche(moisSuivant(moisAffiche, -1))}
          >
            ‹
          </button>
          <span className="calendar-title" aria-live="polite">
            {libelleMois(moisAffiche)}
          </span>
          <button
            type="button"
            className="calendar-nav"
            aria-label="Mois suivant"
            disabled={comparerMois(moisAffiche, moisDe(periode.fin)) >= 0}
            onClick={() => setMoisAffiche(moisSuivant(moisAffiche, 1))}
          >
            ›
          </button>
        </div>

        <div className="calendar-grid">
          {joursDeLaSemaine.map((libelle) => (
            <span key={libelle} className="calendar-weekday">
              {libelle}
            </span>
          ))}
          {casesDuMois(moisAffiche).map((item, index) => {
            if (!item) return <span key={`vide-${index}`} />;
            const choisi = jour?.getTime() === item.getTime();
            return (
              <button
                key={item.getTime()}
                type="button"
                className={
                  choisi ? "calendar-day calendar-day-selected" : "calendar-day"
                }
                aria-label={jourLong(item)}
                aria-pressed={choisi}
                disabled={!estReservable(item, periode, duree, creneaux)}
                onClick={() => onJour(item)}
              >
                {item.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Créneaux du jour choisi */}
      <div>
        {jour ? (
          <>
            <p className="slots-title">{jourLong(jour)}</p>
            <div className="slots">
              {creneauxDe(jour).map((creneau) => {
                const choisi = creneau.heure === heure;
                return (
                  <button
                    key={creneau.heure}
                    type="button"
                    className={choisi ? "slot slot-selected" : "slot"}
                    disabled={!creneau.disponible}
                    aria-pressed={choisi}
                    onClick={() => onHeure(creneau.heure)}
                  >
                    {creneau.heure}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <p className="hint">
            Choisissez un jour pour voir les créneaux disponibles.
          </p>
        )}
      </div>
    </div>
  );
}
