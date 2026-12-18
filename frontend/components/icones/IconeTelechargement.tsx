import Icone from "@/components/icones/Icone";

/** Icône de téléchargement (flèche vers le bas). */
export default function IconeTelechargement({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </Icone>
  );
}
