import Link from "next/link";
import IconeChevron from "@/components/icones/IconeChevron";

/** Lien de retour vers la page parente, précédé d'un chevron. */
export default function LienRetour({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="retour">
      <IconeChevron sens="gauche" className="icon icon-en-ligne" />
      {children}
    </Link>
  );
}
