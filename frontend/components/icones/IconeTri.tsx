import Icone from "@/components/icones/Icone";

/** Tri : flèche vers le bas et barres décroissantes (récentes d'abord), ou vers le haut et barres croissantes. */
export default function IconeTri({ sens, className }: { sens: "decroissant" | "croissant"; className?: string }) {
  return (
    <Icone className={className}>
      {sens === "decroissant" ? (
        <path d="m3 16 4 4 4-4M7 20V4M11 4h10M11 8h7M11 12h4" />
      ) : (
        <path d="m3 8 4-4 4 4M7 4v16M11 12h4M11 16h7M11 20h10" />
      )}
    </Icone>
  );
}
