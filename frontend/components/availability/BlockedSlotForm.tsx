"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import ChoixMotif, { enOptions, motifRetenu } from "@/components/ui/ChoixMotif";
import Message from "@/components/ui/Message";
import type { NewBlockedSlot } from "@/lib/availability";
import { getToday } from "@/lib/calendar";

const emptyValues = { day: "", startTime: "", endTime: "", motif: "", precision: "" };

type Props = {
  /** Motifs réglés par l'administrateur. */
  reasons: string[];
  /** Renvoie vrai si le créneau est enregistré. */
  onAdd: (blockedSlot: NewBlockedSlot) => Promise<boolean>;
};

/** Ajout d'un créneau bloqué : motif obligatoire, choisi dans la liste ou saisi (« Autre »). */
export default function BlockedSlotForm({ reasons, onAdd }: Props) {
  const fieldIds = { day: useId(), startTime: useId(), endTime: useId() };
  const [values, setValues] = useState(emptyValues);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function change(changes: Partial<typeof emptyValues>) {
    setValues((previousValues) => ({ ...previousValues, ...changes }));
    setError(null);
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { day, startTime, endTime, motif, precision } = values;
    const reason = motifRetenu(motif, precision);
    if (!day || !startTime || !endTime) return setError("Indiquez la date et les heures du créneau à bloquer.");
    if (endTime <= startTime) return setError("L’heure de fin doit être après l’heure de début.");
    if (day < getToday()) return setError("Cette date est déjà passée.");
    if (!reason) return setError(motif ? "Précisez le motif du créneau bloqué." : "Choisissez le motif du créneau bloqué.");
    setIsSaving(true);
    if (await onAdd({ day, startTime, endTime, reason })) setValues(emptyValues);
    setIsSaving(false);
  }

  return (
    <form className="form-ligne" onSubmit={add} noValidate>
      <Champ id={fieldIds.day} label="Date" requis>
        <input id={fieldIds.day} type="date" value={values.day} onChange={(event) => change({ day: event.target.value })} />
      </Champ>
      <Champ id={fieldIds.startTime} label="De" requis>
        <input id={fieldIds.startTime} type="time" step={900} value={values.startTime} onChange={(event) => change({ startTime: event.target.value })} />
      </Champ>
      <Champ id={fieldIds.endTime} label="À" requis>
        <input id={fieldIds.endTime} type="time" step={900} value={values.endTime} onChange={(event) => change({ endTime: event.target.value })} />
      </Champ>
      <ChoixMotif options={enOptions(reasons)} motif={values.motif} precision={values.precision} exemple="Ex. : visite à domicile" onChange={change} />
      <button type="submit" className="btn" disabled={isSaving}>
        Bloquer ce créneau
      </button>
      {error && <Message type="erreur">{error}</Message>}
    </form>
  );
}
