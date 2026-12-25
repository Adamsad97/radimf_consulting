import Link from "next/link";
import { describeSlot, type SlotChoice } from "@/lib/appointments";
import type { ServiceOffering } from "@/lib/service-offerings";

type Props = {
  serviceOffering: ServiceOffering;
  slot: SlotChoice;
  isSignedIn: boolean;
  agencyPhoneNumber: string;
  onRestart: () => void;
};

/** Écran affiché une fois le rendez-vous confirmé. */
export default function BookingConfirmation({ serviceOffering, slot, isSignedIn, agencyPhoneNumber, onRestart }: Props) {
  return (
    <div className="booking">
      <h2>Rendez-vous confirmé</h2>
      <p>{serviceOffering.title} le {describeSlot(slot)}.</p>
      <p className="note">
        La confirmation vous est envoyée par e-mail.
        {!isSignedIn && ` Pour modifier ou annuler ce rendez-vous, appelez l'agence au ${agencyPhoneNumber}.`}
      </p>
      <div className="booking-actions">
        <Link href={isSignedIn ? "/espace-beneficiaire/rendez-vous" : "/"} className="btn">
          {isSignedIn ? "Voir mes rendez-vous" : "Retour à l'accueil"}
        </Link>
        <button type="button" className="btn btn-outline" onClick={onRestart}>
          Prendre un autre rendez-vous
        </button>
      </div>
    </div>
  );
}
