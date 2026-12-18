"use client";

import { useId, useState } from "react";
import ChoixCreneau from "@/components/rendez-vous/ChoixCreneau";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { jourDe, type RendezVousBeneficiaire } from "@/lib/mes-rendez-vous";
import { consultationDuRdv, jourLong, type Periode } from "@/lib/rendez-vous";

type Props = {
  /** Rendez-vous à modifier ; null = fenêtre fermée. */
  rdv: RendezVousBeneficiaire | null;
  periode: Periode | null;
  onFermer: () => void;
  onValider: (jour: Date, heure: string) => void;
};

/** Fenêtre de modification : choix d'un nouveau créneau. */
export default function FenetreModification({ rdv, periode, onFermer, onValider }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={rdv !== null} onFermer={onFermer} titreId={titreId} className="modal modal-large">
      {rdv && periode && (
        // Contenu remonté à chaque ouverture : le choix repart de zéro.
        <Contenu key={rdv.id} rdv={rdv} periode={periode} titreId={titreId} onFermer={onFermer} onValider={onValider} />
      )}
    </Fenetre>
  );
}

function Contenu({
  rdv,
  periode,
  titreId,
  onFermer,
  onValider,
}: {
  rdv: RendezVousBeneficiaire;
  periode: Periode;
  titreId: string;
  onFermer: () => void;
  onValider: (jour: Date, heure: string) => void;
}) {
  const [jour, setJour] = useState<Date | null>(null);
  const [heure, setHeure] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const consultation = consultationDuRdv(rdv);

  function valider() {
    if (!jour || !heure) {
      setErreur("Choisissez un jour puis un créneau.");
      return;
    }
    onValider(jour, heure);
  }

  return (
    <>
      <h2 id={titreId}>Modifier le rendez-vous</h2>
      <p className="hint">
        Actuellement : {jourLong(jourDe(rdv))} à {rdv.heure} · {consultation.title}
      </p>
      <ChoixCreneau
        duree={consultation.duration}
        periode={periode}
        jour={jour}
        heure={heure}
        onJour={(choix) => {
          setJour(choix);
          setHeure(null);
          setErreur(null);
        }}
        onHeure={(choix) => {
          setHeure(choix);
          setErreur(null);
        }}
      />
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Fermer
        </button>
        <button type="button" className="btn" onClick={valider}>
          Valider le nouveau créneau
        </button>
      </div>
    </>
  );
}
