"use client";

import Link from "next/link";
import { addClosure, addPublicHolidays, removeClosure } from "@/app/actions/settings";
import AvailabilityList from "@/components/availability/AvailabilityList";
import ClosureForm from "@/components/settings/ClosureForm";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import type { Closure } from "@/lib/closures";
import { formatLongDay } from "@/lib/format-date-time";
import { nombre } from "@/lib/texte";

/** Fermetures exceptionnelles : fermetures ponctuelles, et jours fériés de l'année en cours et de la suivante. */
export default function Closures({ closures, currentYear }: { closures: Closure[]; currentYear: number }) {
  const feedback = useActionFeedback();

  async function closePublicHolidays(year: number) {
    const result = await addPublicHolidays(year);
    if (result.error !== null) return feedback.showError(result.error);
    const addedCount = result.data.length;
    feedback.showSuccess(addedCount > 0
      ? `${nombre(addedCount, `jour férié ${year} ajouté`, `jours fériés ${year} ajoutés`)}.`
      : `Aucun jour férié ${year} à ajouter : ils sont passés ou déjà fermés.`);
  }

  return (
    <>
      {feedback.message}
      <div className="booking-actions">
        {[currentYear, currentYear + 1].map((year) => (
          <button key={year} type="button" className="btn btn-outline" onClick={() => closePublicHolidays(year)}>
            + Jours fériés {year}
          </button>
        ))}
      </div>

      <AvailabilityList emptyText="Aucune fermeture prévue." paginationLabel="fermetures"
        items={closures.map(({ id, firstDay, lastDay, reason, appointmentCount }) => ({
          id, startsAt: firstDay, title: reason, removalLabel: `la fermeture « ${reason} »`,
          detail: firstDay === lastDay ? formatLongDay(firstDay) : `du ${formatLongDay(firstDay)} au ${formatLongDay(lastDay)}`,
          warning: appointmentCount > 0 && (
            <>{nombre(appointmentCount, "rendez-vous", "rendez-vous")} déjà pris : à déplacer depuis <Link href="/espace-admin/agendas">les agendas des agents</Link>.</>
          ),
        }))}
        onRemove={(closureId) => feedback.run(() => removeClosure(closureId), "La fermeture a été retirée.")} />

      <h3>Ajouter une fermeture</h3>
      <ClosureForm onAdd={(closure) => feedback.run(() => addClosure(closure), `La fermeture « ${closure.reason} » a été ajoutée.`)} />
    </>
  );
}
