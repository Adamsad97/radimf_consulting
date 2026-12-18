import Link from "next/link";
import type { Coordonnees } from "@/components/formulaires/ChampsCoordonnees";
import Message from "@/components/ui/Message";
import { texteInvitation, type Invitation } from "@/lib/invitation";
import { jourLong, type Consultation } from "@/lib/rendez-vous";

type Props = {
  coordonnees: Coordonnees;
  consultation: Consultation;
  jour: Date;
  heure: string;
  agent: string;
  /** Nouveau bénéficiaire : une fiche a été créée. */
  nouveau: boolean;
  invitation: Invitation;
  onAutre: () => void;
};

/** Écran affiché après la programmation d'un rendez-vous par un agent. */
export default function ConfirmationProgrammation({
  coordonnees,
  consultation,
  jour,
  heure,
  agent,
  nouveau,
  invitation,
  onAutre,
}: Props) {
  return (
    <div className="booking">
      <h2>Rendez-vous programmé</h2>
      <p>
        {coordonnees.prenoms} {coordonnees.nom} · {consultation.title} le {jourLong(jour)} à {heure}.
      </p>
      <p>Agent : {agent}</p>
      {nouveau && (
        <Message type="succes">
          Une fiche bénéficiaire a été créée pour cette personne.
          {texteInvitation(invitation)}
        </Message>
      )}
      <p className="note">Démonstration uniquement : aucun rendez-vous n&apos;a été réellement programmé.</p>
      <div className="booking-actions">
        <Link href="/espace-pro/agendas" className="btn">
          Retour à l&apos;agenda
        </Link>
        <button type="button" className="btn btn-outline" onClick={onAutre}>
          Programmer un autre rendez-vous
        </button>
      </div>
    </div>
  );
}
