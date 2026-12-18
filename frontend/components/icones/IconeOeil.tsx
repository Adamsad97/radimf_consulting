import Icone from "@/components/icones/Icone";

/** Œil ; « barre » : œil barré (masquer ce qui est affiché). */
export default function IconeOeil({ className, barre }: { className?: string; barre?: boolean }) {
  return (
    <Icone className={className}>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {barre && <path d="m3 3 18 18" />}
    </Icone>
  );
}
