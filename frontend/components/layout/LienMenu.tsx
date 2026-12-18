import Link from "next/link";
import { estLienActif, type LienMenu as Lien } from "@/lib/site";

/** Lien du menu principal : mis en évidence sur sa page ; « cta » pour le lien mis en avant (Prendre rendez-vous). */
export default function LienMenu({ lien, pathname, onClick }: { lien: Lien; pathname: string | null; onClick: () => void }) {
  const actif = estLienActif(lien.href, pathname);
  const classes = [actif && "active", lien.misEnAvant && "cta"].filter(Boolean).join(" ");
  return (
    <Link href={lien.href} className={classes || undefined} aria-current={actif ? "page" : undefined} onClick={onClick}>
      {lien.label}
    </Link>
  );
}
