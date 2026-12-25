"use client";

import { useState } from "react";
import WeekDayRow, { type WeekDayLabels } from "@/components/availability/WeekDayRow";
import Message from "@/components/ui/Message";
import { findWeekErrors, weekdayNames, type WeekDay } from "@/lib/availability";

type Props = {
  initialDays: WeekDay[];
  labels: WeekDayLabels;
  /** Affichée si aucun jour n'est ouvert ; sans texte, une semaine vide est acceptée. */
  emptyWeekError?: string;
  buttonText: string;
  successText: string;
  /** Renvoie l'erreur à afficher, ou null. */
  onSave: (days: WeekDay[]) => Promise<string | null>;
};

/** Semaine : jours travaillés par un agent, ou jours d'ouverture de l'agence, et leurs plages horaires. */
export default function WeekEditor({ initialDays, labels, emptyWeekError, buttonText, successText, onSave }: Props) {
  const [days, setDays] = useState(initialDays);
  const [errors, setErrors] = useState<string[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function save() {
    const foundErrors = findWeekErrors(days, labels.open);
    if (emptyWeekError && !days.some(({ isOpen }) => isOpen)) foundErrors.push(emptyWeekError);
    setErrors(foundErrors);
    if (foundErrors.length > 0) return;
    setIsSaving(true);
    const error = await onSave(days);
    setIsSaving(false);
    setErrors(error === null ? [] : [error]);
    setIsSaved(error === null);
  }

  return (
    <>
      <div className="week-editor">
        {days.map((day, index) => (
          <WeekDayRow key={weekdayNames[index]} dayName={weekdayNames[index]} day={day} labels={labels}
            onChange={(changedDay) => { setDays(days.map((previousDay, dayIndex) => (dayIndex === index ? changedDay : previousDay))); setIsSaved(false); }} />
        ))}
      </div>
      {errors.length > 0 && (
        <div role="alert" className="notice-erreur">
          {errors.map((error) => <p key={error} className="form-error">{error}</p>)}
        </div>
      )}
      {isSaved && <Message type="succes">{successText}</Message>}
      <button type="button" className="btn" disabled={isSaving} onClick={save}>
        {buttonText}
      </button>
    </>
  );
}
