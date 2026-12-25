import type { ReactNode } from "react";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import type { ServiceOffering, SlotChoice } from "@/lib/appointments";
import { formatLongDay, formatTime } from "@/lib/format-date-time";
import { formatPhoneNumber, getFullName, type PersonName } from "@/lib/person";
import { libelleDuree, libellePrix } from "@/lib/prestations";

type Props = {
  serviceOffering: ServiceOffering;
  slot: SlotChoice;
  /** Sans coordonnées pour une personne connectée : l'API les connaît déjà. */
  person: PersonName & { email?: string | null; phoneNumber?: string | null };
  /** Lignes ajoutées après le contact (l'agent, côté espace agent). */
  children?: ReactNode;
  error: string | null;
  isSaving: boolean;
  onEdit: () => void;
  onConfirm: () => void;
};

/** Dernière étape d'une prise de rendez-vous : récapitulatif avant confirmation. */
export default function SummaryStep({ serviceOffering: { title, durationInMinutes, priceInCents }, slot, person, children, error, isSaving, onEdit, onConfirm }: Props) {
  const contactDetails = [person.email, person.phoneNumber && formatPhoneNumber(person.phoneNumber.replace(/\s/g, ""))].filter(Boolean);
  return (
    <>
      <h2>Récapitulatif</h2>
      <LigneInfo label="Consultation"><strong>{title}</strong></LigneInfo>
      <LigneInfo label="Durée · tarif"><strong>{libelleDuree(durationInMinutes)} · {libellePrix(priceInCents && priceInCents / 100)}</strong></LigneInfo>
      <LigneInfo label="Date"><strong>{formatLongDay(slot.day)}</strong></LigneInfo>
      <LigneInfo label="Heure"><strong>{formatTime(slot.startTime)}</strong></LigneInfo>
      <LigneInfo label="Nom"><strong>{getFullName(person)}</strong></LigneInfo>
      {contactDetails.length > 0 && <LigneInfo label="Contact"><strong>{contactDetails.join(" · ")}</strong></LigneInfo>}
      {children}
      {error && <Message type="alerte">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" disabled={isSaving} onClick={onEdit}>
          Modifier
        </button>
        <button type="button" className="btn" disabled={isSaving} onClick={onConfirm}>
          {isSaving ? "Enregistrement…" : "Confirmer le rendez-vous"}
        </button>
      </div>
    </>
  );
}
