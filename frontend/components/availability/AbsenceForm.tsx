"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import ChoixMotif, { enOptions, motifRetenu } from "@/components/ui/ChoixMotif";
import Message from "@/components/ui/Message";
import { absenceReasons, type NewAbsence } from "@/lib/availability";
import { getToday } from "@/lib/calendar";

const emptyValues = { firstDay: "", lastDay: "", motif: "", precision: "" };

/** Ajout d'une absence : motif obligatoire, choisi dans la liste ou saisi (« Autre »). `onAdd` renvoie vrai si elle est enregistrée. */
export default function AbsenceForm({ onAdd }: { onAdd: (absence: NewAbsence) => Promise<boolean> }) {
  const fieldIds = { firstDay: useId(), lastDay: useId() };
  const [values, setValues] = useState(emptyValues);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function change(changes: Partial<typeof emptyValues>) {
    setValues((previousValues) => ({ ...previousValues, ...changes }));
    setError(null);
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { firstDay, lastDay, motif, precision } = values;
    const reason = motifRetenu(motif, precision);
    if (!firstDay || !lastDay) return setError("Indiquez les dates de début et de fin de l’absence.");
    if (lastDay < firstDay) return setError("La date de fin doit être après la date de début.");
    if (lastDay < getToday()) return setError("Cette période est déjà passée.");
    if (!reason) return setError(motif ? "Précisez le motif de l’absence." : "Choisissez le motif de l’absence.");
    setIsSaving(true);
    if (await onAdd({ firstDay, lastDay, reason })) setValues(emptyValues);
    setIsSaving(false);
  }

  return (
    <form className="form-ligne" onSubmit={add} noValidate>
      <Champ id={fieldIds.firstDay} label="Du" requis>
        <input id={fieldIds.firstDay} type="date" value={values.firstDay} onChange={(event) => change({ firstDay: event.target.value })} />
      </Champ>
      <Champ id={fieldIds.lastDay} label="Au" requis>
        <input id={fieldIds.lastDay} type="date" min={values.firstDay || undefined} value={values.lastDay} onChange={(event) => change({ lastDay: event.target.value })} />
      </Champ>
      <ChoixMotif options={enOptions(absenceReasons)} motif={values.motif} precision={values.precision} exemple="Ex. : événement familial" onChange={change} />
      <button type="submit" className="btn" disabled={isSaving}>
        Ajouter l&apos;absence
      </button>
      {error && <Message type="erreur">{error}</Message>}
    </form>
  );
}
