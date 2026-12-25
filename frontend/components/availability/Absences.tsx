"use client";

import { addAbsence, removeAbsence } from "@/app/actions/availability";
import AbsenceForm from "@/components/availability/AbsenceForm";
import AvailabilityList from "@/components/availability/AvailabilityList";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import type { Absence } from "@/lib/availability";
import { formatLongDay } from "@/lib/format-date-time";

/** Absences de l'agent (congés, formation…) : pendant une absence, aucun créneau n'est proposé. */
export default function Absences({ absences }: { absences: Absence[] }) {
  const feedback = useActionFeedback();
  return (
    <>
      <p className="hint">Les rendez-vous déjà pris sur la période sont à réaffecter depuis l&apos;agenda.</p>
      {feedback.message}
      <AvailabilityList emptyText="Aucune absence prévue." paginationLabel="absences"
        items={absences.map(({ id, firstDay, lastDay, reason }) => {
          const period = `du ${formatLongDay(firstDay)} au ${formatLongDay(lastDay)}`;
          return { id, startsAt: firstDay, title: reason, detail: period, removalLabel: `l'absence ${period}` };
        })}
        onRemove={(id) => feedback.run(() => removeAbsence(id), "Absence retirée.")} />
      <AbsenceForm onAdd={(absence) => feedback.run(() => addAbsence(absence), "Absence ajoutée.")} />
    </>
  );
}
