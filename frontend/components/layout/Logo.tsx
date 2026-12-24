import Link from "next/link";
import EmblemeRadimf from "@/components/layout/EmblemeRadimf";
import { site } from "@/lib/site";

/** Logo de l'en-tête : emblème, nom et mention « Services & Consulting », lien vers l'accueil. */
export default function Logo() {
  return (
    <Link href="/" className="brand">
      <EmblemeRadimf className="brand-embleme" />
      <span>
        {site.name}
        <small>{site.tagline}</small>
      </span>
    </Link>
  );
}
