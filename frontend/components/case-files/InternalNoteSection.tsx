"use client";

import { useId, useState, type FormEvent } from "react";
import { addInternalNote } from "@/app/actions/case-files";
import EntryList from "@/components/case-files/EntryList";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";

/** Observations internes : notes réservées aux agents, jamais visibles par le bénéficiaire. */
export default function InternalNoteSection({ caseFile: { id, internalNotes }, isEditable, feedback, viewerId }: CaseFileSectionProps & { viewerId: string }) {
  const fieldId = useId();
  const [text, setText] = useState("");

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (text.trim() && await feedback.run(() => addInternalNote(id, text.trim()), "Observation interne ajoutée.")) setText("");
  }

  return (
    <Section titre="Observations internes" aide={<><strong>Visibles uniquement par les agents</strong> : le bénéficiaire ne les voit jamais.</>}>
      {internalNotes.length > 0
        ? <EntryList entries={internalNotes} viewerId={viewerId} label={<span className="pill pill-neutre pill-apres">Interne</span>} />
        : <Vide>Aucune observation.</Vide>}
      {isEditable && (
        <form onSubmit={add}>
          <label htmlFor={fieldId} className="texte-masque">Nouvelle observation interne</label>
          <textarea id={fieldId} className="writing-field" placeholder="Nouvelle observation interne…" value={text} onChange={(event) => setText(event.target.value)} />
          <button type="submit" className="btn btn-outline" disabled={feedback.isRunning}>
            + Ajouter l&apos;observation
          </button>
        </form>
      )}
    </Section>
  );
}
