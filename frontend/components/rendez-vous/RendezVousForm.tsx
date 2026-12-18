"use client";

import { useState } from "react";
import {
  coordonneesVides,
  type Coordonnees,
} from "@/components/formulaires/ChampsCoordonnees";
import ConfirmationRendezVous from "@/components/rendez-vous/ConfirmationRendezVous";
import EtapeConsultation from "@/components/rendez-vous/EtapeConsultation";
import EtapeCoordonnees from "@/components/rendez-vous/EtapeCoordonnees";
import EtapeCreneau from "@/components/rendez-vous/EtapeCreneau";
import EtapeRecapitulatif from "@/components/rendez-vous/EtapeRecapitulatif";
import IndicateurEtapes from "@/components/rendez-vous/IndicateurEtapes";
import { periodeReservable, type Consultation, type Periode } from "@/lib/rendez-vous";

const etapes = ["Consultation", "Créneau", "Coordonnées", "Confirmation"];

/**
 * Parcours de prise de rendez-vous en 4 étapes.
 * Un créneau disponible est confirmé immédiatement.
 * Aucune réservation réelle tant que le back-end n'est pas branché.
 */
export default function RendezVousForm() {
  const [etape, setEtape] = useState(1);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [periode, setPeriode] = useState<Periode | null>(null);
  const [jour, setJour] = useState<Date | null>(null);
  const [heure, setHeure] = useState<string | null>(null);
  const [coordonnees, setCoordonnees] = useState<Coordonnees>(coordonneesVides);
  const [precisions, setPrecisions] = useState("");
  const [confirme, setConfirme] = useState(false);

  function choisirConsultation(choix: Consultation) {
    if (choix.id !== consultation?.id) {
      // La durée change : les jours et créneaux disponibles aussi.
      setConsultation(choix);
      setJour(null);
      setHeure(null);
    }
  }

  function allerAuxCreneaux() {
    // La période est calculée au moment du clic, à partir de la date du jour.
    if (!periode) setPeriode(periodeReservable(new Date()));
    setEtape(2);
  }

  function choisirJour(choix: Date) {
    setJour(choix);
    setHeure(null);
  }

  function confirmer() {
    // TODO : enregistrer le rendez-vous via l'API une fois le back-end disponible.
    setConfirme(true);
  }

  if (confirme && consultation && jour && heure) {
    return <ConfirmationRendezVous consultation={consultation} jour={jour} heure={heure} />;
  }

  return (
    <div className="booking">
      <IndicateurEtapes
        etapes={etapes}
        actuelle={etape}
        label="Étapes de la prise de rendez-vous"
      />

      {etape === 1 && (
        <EtapeConsultation
          choix={consultation}
          onChoisir={choisirConsultation}
          onContinuer={allerAuxCreneaux}
        />
      )}

      {etape === 2 && consultation && periode && (
        <EtapeCreneau
          consultation={consultation}
          periode={periode}
          jour={jour}
          heure={heure}
          onJour={choisirJour}
          onHeure={setHeure}
          onRetour={() => setEtape(1)}
          onContinuer={() => setEtape(3)}
        />
      )}

      {etape === 3 && (
        <EtapeCoordonnees
          coordonnees={coordonnees}
          precisions={precisions}
          onCoordonnee={(champ, valeur) =>
            setCoordonnees((actuelles) => ({ ...actuelles, [champ]: valeur }))
          }
          onPrecisions={setPrecisions}
          onRetour={() => setEtape(2)}
          onContinuer={() => setEtape(4)}
        />
      )}

      {etape === 4 && consultation && jour && heure && (
        <EtapeRecapitulatif
          consultation={consultation}
          jour={jour}
          heure={heure}
          coordonnees={coordonnees}
          onModifier={() => setEtape(3)}
          onConfirmer={confirmer}
        />
      )}
    </div>
  );
}
