import Icone from "@/components/icones/Icone";

/** Icône « burger » (trois traits). */
export default function IconeMenu({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Icone>
  );
}
