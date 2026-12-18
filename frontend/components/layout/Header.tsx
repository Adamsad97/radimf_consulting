import Link from "next/link";
import { Suspense } from "react";
import MenuPrincipal from "@/components/layout/MenuPrincipal";
import NavLinks from "@/components/layout/NavLinks";
import { site } from "@/lib/site";

/** En-tête du site (composant serveur ; seul le menu est un composant client). */
export default function Header() {
  return (
    <header className="site-header">
      <div className="head">
        <Link href="/" className="brand">
          {site.name}
          <small>{site.tagline}</small>
        </Link>

        {/* Sur une adresse variable, l'adresse n'est connue qu'à la visite :
            Suspense est requis par Next.js 16 (Cache Components). */}
        <Suspense fallback={<MenuPrincipal />}>
          <NavLinks />
        </Suspense>
      </div>
    </header>
  );
}
