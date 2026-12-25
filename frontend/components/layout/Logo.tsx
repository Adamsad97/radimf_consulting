import Link from "next/link";
import EmblemeRadimf from "@/components/layout/EmblemeRadimf";
import { fetchAgency } from "@/lib/fetch-agency";
import { site } from "@/lib/site";

/** Logo de l'en-tête : emblème, nom et mention « Services & Consulting », lien vers l'accueil. */
export default async function Logo() {
  const { name } = await fetchAgency();
  return (
    <Link href="/" className="brand">
      <EmblemeRadimf className="brand-embleme" />
      <span>
        {name}
        <small>{site.tagline}</small>
      </span>
    </Link>
  );
}
