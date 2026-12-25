import BoutonTri, { libellesAVenir } from "@/components/ui/BoutonTri";
import type { SessionOrder } from "@/lib/workshops";

type Props = { order: SessionOrder; onChange: (order: SessionOrder) => void; isUpcoming?: boolean };

/** Tri des sessions par date. */
export default function SessionSortButton({ order, onChange, isUpcoming = true }: Props) {
  return (
    <BoutonTri ordre={order === "oldest" ? "ancien" : "recent"} libelles={isUpcoming ? libellesAVenir : undefined}
      onChange={(newOrder) => onChange(newOrder === "ancien" ? "oldest" : "newest")} />
  );
}
