"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { getToday } from "@/lib/calendar";
import type { NewClosure } from "@/lib/closures";

const emptyClosure: NewClosure = { firstDay: "", lastDay: "", reason: "" };

/** Ajout d'une fermeture : un jour ou une période, et son motif. `onAdd` renvoie vrai si elle est enregistrée. */
export default function ClosureForm({ onAdd }: { onAdd: (closure: NewClosure) => Promise<boolean> }) {
  const fieldIds = { firstDay: useId(), lastDay: useId(), reason: useId() };
  const [values, setValues] = useState(emptyClosure);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const change = (changes: Partial<NewClosure>) => { setValues({ ...values, ...changes }); setError(null); };

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { firstDay } = values;
    const lastDay = values.lastDay || firstDay; // un seul jour si la fin n'est pas précisée
    const reason = values.reason.trim();
    if (!firstDay) return setError("Indiquez le premier jour de fermeture.");
    if (lastDay < firstDay) return setError("Le dernier jour doit être après le premier.");
    if (lastDay < getToday()) return setError("Cette période est déjà passée.");
    if (!reason) return setError("Indiquez le motif (affiché aux agents).");
    setIsSaving(true);
    if (await onAdd({ firstDay, lastDay, reason })) setValues(emptyClosure);
    setIsSaving(false);
  }

  return (
    <form className="form-ligne" onSubmit={add} noValidate>
      <Champ id={fieldIds.firstDay} label="Du" requis>
        <input id={fieldIds.firstDay} type="date" value={values.firstDay} onChange={(event) => change({ firstDay: event.target.value })} />
      </Champ>
      <Champ id={fieldIds.lastDay} label="Au (facultatif)">
        <input id={fieldIds.lastDay} type="date" min={values.firstDay || undefined} value={values.lastDay} onChange={(event) => change({ lastDay: event.target.value })} />
      </Champ>
      <Champ id={fieldIds.reason} label="Motif" requis>
        <input id={fieldIds.reason} maxLength={200} value={values.reason} placeholder="Ex. : Fermeture estivale" onChange={(event) => change({ reason: event.target.value })} />
      </Champ>
      <button type="submit" className="btn" disabled={isSaving}>Ajouter la fermeture</button>
      {error && <Message type="erreur">{error}</Message>}
    </form>
  );
}
