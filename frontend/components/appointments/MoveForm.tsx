"use client";

import { useState, type ReactNode } from "react";
import SlotPicker from "@/components/appointments/SlotPicker";
import Message from "@/components/ui/Message";
import type { SlotChoice, SlotSearch } from "@/lib/appointments";

type Props = {
  titleId: string;
  title: string;
  /** Créneaux libres de l'agent du rendez-vous ; le créneau actuel ne compte pas comme pris. */
  search: SlotSearch;
  backText: string;
  error: string | null;
  isSaving: boolean;
  onBack: () => void;
  onConfirm: (slot: SlotChoice) => void;
  /** Rappel ou aide, au-dessus du calendrier. */
  children?: ReactNode;
};

/** Choix d'un nouveau créneau pour déplacer un rendez-vous. */
export default function MoveForm({ titleId, title, search, backText, error, isSaving, onBack, onConfirm, children }: Props) {
  const [chosenSlot, setChosenSlot] = useState<SlotChoice | null>(null);
  const [isSlotMissing, setIsSlotMissing] = useState(false);

  function choose(slot: SlotChoice | null) {
    setChosenSlot(slot);
    setIsSlotMissing(false);
  }

  return (
    <>
      <h2 id={titleId}>{title}</h2>
      {children}
      {/* Après un refus, les créneaux sont relus : celui choisi vient peut-être d'être pris. */}
      <SlotPicker key={error} search={search} chosenSlot={chosenSlot} onChoose={choose} onDayChange={() => choose(null)} />
      {(isSlotMissing || error) && <Message type="erreur">{isSlotMissing ? "Choisissez un jour puis un créneau." : error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onBack}>
          {backText}
        </button>
        <button type="button" className="btn" disabled={isSaving} onClick={() => (chosenSlot ? onConfirm(chosenSlot) : setIsSlotMissing(true))}>
          Valider le nouveau créneau
        </button>
      </div>
    </>
  );
}
