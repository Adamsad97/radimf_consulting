"use client";

import { useState } from "react";
import SlotPicker from "@/components/appointments/SlotPicker";
import Message from "@/components/ui/Message";
import type { SlotChoice } from "@/lib/appointments";

type Props = {
  titleId: string;
  appointmentId: string;
  /** Seuls les créneaux libres de cet agent sont proposés ; le créneau actuel ne compte pas comme pris. */
  agentId: string;
  error: string | null;
  isSaving: boolean;
  onBack: () => void;
  onConfirm: (slot: SlotChoice) => void;
};

/** Choix d'un nouveau créneau pour déplacer un rendez-vous. */
export default function MoveForm({ titleId, appointmentId, agentId, error, isSaving, onBack, onConfirm }: Props) {
  const [chosenSlot, setChosenSlot] = useState<SlotChoice | null>(null);
  const [isSlotMissing, setIsSlotMissing] = useState(false);

  function choose(slot: SlotChoice | null) {
    setChosenSlot(slot);
    setIsSlotMissing(false);
  }

  return (
    <>
      <h2 id={titleId}>Déplacer le rendez-vous</h2>
      {/* Après un refus, les créneaux sont relus : celui choisi vient peut-être d'être pris. */}
      <SlotPicker key={error} search={{ agentId, appointmentId }} chosenSlot={chosenSlot} onChoose={choose} onDayChange={() => choose(null)} />
      {(isSlotMissing || error) && <Message type="erreur">{isSlotMissing ? "Choisissez un jour puis un créneau." : error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onBack}>
          Retour
        </button>
        <button type="button" className="btn" disabled={isSaving} onClick={() => (chosenSlot ? onConfirm(chosenSlot) : setIsSlotMissing(true))}>
          Valider le nouveau créneau
        </button>
      </div>
    </>
  );
}
