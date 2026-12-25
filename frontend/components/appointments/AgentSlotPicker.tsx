"use client";

import SlotPicker from "@/components/appointments/SlotPicker";
import { doPeriodsOverlap, type AgentSlotSearch, type OccupiedPeriod, type SlotChoice } from "@/lib/appointments";

type Props = {
  search: AgentSlotSearch;
  agentName: string;
  durationInMinutes: number;
  chosenSlot: SlotChoice | null;
  /** Créneaux déjà choisis chez cet agent, pas encore enregistrés : ils ne sont plus proposés. */
  reservedPeriods: OccupiedPeriod[];
  onChoose: (slot: SlotChoice) => void;
};

/** Créneaux d'un agent, dans la liste des personnes à lui confier. */
export default function AgentSlotPicker({ agentName, durationInMinutes, reservedPeriods, ...pickerProps }: Props) {
  return (
    <div className="agent-slots">
      <p className="hint">Créneaux libres de {agentName} (les créneaux barrés sont déjà pris) :</p>
      <SlotPicker {...pickerProps} isReserved={(slot) => reservedPeriods.some((period) => doPeriodsOverlap(period, { ...slot, durationInMinutes }))} />
    </div>
  );
}
