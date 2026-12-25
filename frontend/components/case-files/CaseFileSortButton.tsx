import BoutonTri from "@/components/ui/BoutonTri";
import type { CaseFileFilters } from "@/lib/case-files";

type Order = CaseFileFilters["order"];

/** Tri des dossiers par date d'ouverture. */
export default function CaseFileSortButton({ order, onChange }: { order: Order; onChange: (order: Order) => void }) {
  return <BoutonTri ordre={order === "oldest" ? "ancien" : "recent"} onChange={(newOrder) => onChange(newOrder === "ancien" ? "oldest" : "newest")} />;
}
