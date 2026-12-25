import BoutonTri, { libellesAVenir } from "@/components/ui/BoutonTri";

/** Ordre d'une liste triée par l'API. */
export type DateOrder = "newest" | "oldest";
type Props = { order: DateOrder; onChange: (order: DateOrder) => void; isUpcoming?: boolean };

/** Tri par date d'une liste lue page par page dans l'API. `isUpcoming` : dates à venir (« du plus proche »). */
export default function DateSortButton({ order, onChange, isUpcoming }: Props) {
  return (
    <BoutonTri ordre={order === "oldest" ? "ancien" : "recent"} libelles={isUpcoming ? libellesAVenir : undefined}
      onChange={(newOrder) => onChange(newOrder === "ancien" ? "oldest" : "newest")} />
  );
}
