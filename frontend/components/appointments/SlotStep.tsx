import SlotPicker from "@/components/appointments/SlotPicker";
import Message from "@/components/ui/Message";
import type { AgentSlotSearch, ServiceOffering, SlotChoice } from "@/lib/appointments";
import { libelleDuree } from "@/lib/prestations";

type Props = {
  serviceOffering: ServiceOffering;
  search: AgentSlotSearch;
  chosenSlot: SlotChoice | null;
  /** Le créneau choisi avant vient d'être pris. */
  error: string | null;
  onChoose: (slot: SlotChoice | null) => void;
  onBack: () => void;
  onContinue: () => void;
};

/** Étape d'une prise de rendez-vous : choix du jour et du créneau. */
export default function SlotStep({ serviceOffering: { title, durationInMinutes }, search, chosenSlot, error, onChoose, onBack, onContinue }: Props) {
  return (
    <>
      <h2>Jour et créneau</h2>
      <p className="hint">{title} · {libelleDuree(durationInMinutes)}</p>
      {error && <Message type="alerte">{error}</Message>}
      <SlotPicker search={search} chosenSlot={chosenSlot} onChoose={onChoose} onDayChange={() => onChoose(null)} />
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onBack}>
          Retour
        </button>
        <button type="button" className="btn" disabled={!chosenSlot} onClick={onContinue}>
          Continuer
        </button>
      </div>
    </>
  );
}
