"use client";

import { useId } from "react";
import CancellationForm from "@/components/appointments/CancellationForm";
import Fenetre from "@/components/ui/Fenetre";
import { jourDe, type RendezVousBeneficiaire } from "@/lib/mes-rendez-vous";
import { consultationDuRdv, jourLong } from "@/lib/rendez-vous";

type Props = {
  /** Rendez-vous à annuler ; null = fenêtre fermée. */
  rdv: RendezVousBeneficiaire | null;
  onFermer: () => void;
  onConfirmer: (motif: string) => void;
};

/** Fenêtre de confirmation d'annulation (espace bénéficiaire). */
export default function FenetreAnnulation({ rdv, onFermer, onConfirmer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={rdv !== null} onFermer={onFermer} titreId={titreId}>
      {rdv && (
        <CancellationForm
          titleId={titreId}
          summary={
            <>
              Rendez-vous du <strong>{jourLong(jourDe(rdv))}</strong> à{" "}
              <strong>{rdv.heure}</strong> · {consultationDuRdv(rdv).title}.
            </>
          }
          onKeep={onFermer}
          onConfirm={onConfirmer}
        />
      )}
    </Fenetre>
  );
}
