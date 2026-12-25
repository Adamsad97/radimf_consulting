"use client";

import { blockSlot, unblockSlot } from "@/app/actions/availability";
import AvailabilityList from "@/components/availability/AvailabilityList";
import BlockedSlotForm from "@/components/availability/BlockedSlotForm";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { formatPeriod, type BlockedSlot } from "@/lib/availability";
import { formatLongDay } from "@/lib/format-date-time";
import { majuscule } from "@/lib/texte";

/** Créneaux ponctuellement bloqués (réunion, permanence extérieure…) : ils ne sont plus proposés aux rendez-vous. */
export default function BlockedSlots({ blockedSlots, reasons }: { blockedSlots: BlockedSlot[]; reasons: string[] }) {
  const feedback = useActionFeedback();
  return (
    <>
      {feedback.message}
      <AvailabilityList emptyText="Aucun créneau bloqué." paginationLabel="créneaux bloqués"
        items={blockedSlots.map(({ id, day, reason, ...period }) => {
          const slotText = `${formatLongDay(day)}, ${formatPeriod(period)}`;
          return { id, startsAt: `${day}T${period.startTime}`, title: majuscule(slotText), detail: reason, removalLabel: `le créneau bloqué du ${slotText}` };
        })}
        onRemove={(id) => feedback.run(() => unblockSlot(id), "Créneau débloqué.")} />
      <BlockedSlotForm reasons={reasons} onAdd={(blockedSlot) => feedback.run(() => blockSlot(blockedSlot), "Créneau bloqué.")} />
    </>
  );
}
