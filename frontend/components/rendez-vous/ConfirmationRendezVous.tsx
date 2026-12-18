import Link from "next/link";
import { jourLong, type Consultation } from "@/lib/rendez-vous";

/** Écran affiché une fois le rendez-vous confirmé. */
export default function ConfirmationRendezVous({
  consultation,
  jour,
  heure,
}: {
  consultation: Consultation;
  jour: Date;
  heure: string;
}) {
  return (
    <div className="booking">
      <h2>Rendez-vous confirmé</h2>
      <p>
        {consultation.title} le {jourLong(jour)} à {heure}.
      </p>
      <p className="note">
        Démonstration uniquement : aucun rendez-vous n&apos;a été réellement
        réservé.
      </p>
      <div className="booking-actions">
        <Link href="/" className="btn">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
