import Link from "next/link";
import Message from "@/components/ui/Message";
import { describeSlot, type SlotChoice } from "@/lib/appointments";
import { getFullName, type PersonName } from "@/lib/person";
import type { ServiceOffering } from "@/lib/service-offerings";

type Props = {
  person: PersonName & { email: string | null };
  serviceOffering: ServiceOffering;
  slot: SlotChoice;
  agentName: string;
  /** Fiche créée avec ce rendez-vous. `isInvitationSent` : null si aucune invitation n'était demandée. */
  createdRecord: { isInvitationSent: boolean | null } | null;
  onRestart: () => void;
};

/** Écran affiché après la programmation d'un rendez-vous par un agent. */
export default function SchedulingConfirmation({ person, serviceOffering, slot, agentName, createdRecord, onRestart }: Props) {
  return (
    <div className="booking">
      <h2>Rendez-vous programmé</h2>
      <p>{getFullName(person)} · {serviceOffering.title} le {describeSlot(slot)}.</p>
      <p>Agent : {agentName}</p>
      {createdRecord && (
        <Message type={createdRecord.isInvitationSent === false ? "alerte" : "succes"}>
          Une fiche bénéficiaire a été créée pour cette personne.
          {createdRecord.isInvitationSent === true && " Une invitation à créer son compte lui a été envoyée par e-mail."}
          {createdRecord.isInvitationSent === false && " L'invitation n'est pas partie : renvoyez-la depuis sa fiche."}
        </Message>
      )}
      <p className="note">
        {person.email ? "La confirmation est envoyée à cette personne par e-mail." : "Cette personne n'a pas d'adresse e-mail : communiquez-lui la date et l'heure."}
      </p>
      <div className="booking-actions">
        <Link href="/espace-pro/agendas" className="btn">
          Retour à l&apos;agenda
        </Link>
        <button type="button" className="btn btn-outline" onClick={onRestart}>
          Programmer un autre rendez-vous
        </button>
      </div>
    </div>
  );
}
