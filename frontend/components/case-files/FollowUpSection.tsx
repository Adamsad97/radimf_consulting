"use client";

import { useId, useState, type FormEvent } from "react";
import { addFollowUpAction, markFollowUpAction } from "@/app/actions/case-files";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";
import { formatDay } from "@/lib/format-date-time";

/** Actions de suivi : rappels datés, à cocher une fois faits. */
export default function FollowUpSection({ caseFile: { id, followUpActions }, isEditable, feedback }: CaseFileSectionProps) {
  const dayId = useId();
  const actionId = useId();
  const [day, setDay] = useState("");
  const [newAction, setNewAction] = useState("");

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!day || !newAction.trim()) return;
    if (!await feedback.run(() => addFollowUpAction(id, day, newAction.trim()), `Action de suivi programmée le ${formatDay(day)}.`)) return;
    setDay("");
    setNewAction("");
  }

  return (
    <Section titre="Actions de suivi">
      {followUpActions.length > 0 ? (
        <ul className="demandes">
          {followUpActions.map((followUpAction) => (
            <li key={followUpAction.id} className={followUpAction.isDone ? "demande follow-up-done" : "demande"}>
              <label className="field-check follow-up">
                <input type="checkbox" checked={followUpAction.isDone} disabled={!isEditable || feedback.isRunning}
                  onChange={({ target: { checked } }) => feedback.run(() => markFollowUpAction(id, followUpAction.id, checked),
                    checked ? "Action marquée comme faite." : "Action marquée comme à faire.")} />
                <span>
                  <strong>{formatDay(followUpAction.day)}</strong> · {followUpAction.action}
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucune action de suivi.</Vide>
      )}
      {isEditable && (
        <form className="ajout-ligne" onSubmit={add}>
          <label htmlFor={dayId} className="texte-masque">Date</label>
          <input id={dayId} type="date" value={day} onChange={(event) => setDay(event.target.value)} />
          <label htmlFor={actionId} className="texte-masque">Action</label>
          <input id={actionId} placeholder="Action (ex. : relancer pour les photos)" maxLength={200} value={newAction}
            onChange={(event) => setNewAction(event.target.value)} />
          <button type="submit" className="btn btn-outline" disabled={feedback.isRunning}>
            + Programmer une action
          </button>
        </form>
      )}
    </Section>
  );
}
