import Icone from "@/components/icones/Icone";

/** Chevron vers la gauche (précédent), la droite (suivant) ou le bas (sous-menu). */
export default function IconeChevron({ sens, className }: { sens: "gauche" | "droite" | "bas"; className?: string }) {
  return (
    <Icone className={className}>
      <path d={{ gauche: "m15 18-6-6 6-6", droite: "m9 18 6-6-6-6", bas: "m6 9 6 6 6-6" }[sens]} />
    </Icone>
  );
}
