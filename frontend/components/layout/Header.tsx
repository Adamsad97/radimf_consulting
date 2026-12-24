import { Suspense } from "react";
import Logo from "@/components/layout/Logo";
import MenuPrincipal from "@/components/layout/MenuPrincipal";
import NavLinks from "@/components/layout/NavLinks";

/** En-tête du site (composant serveur ; seul le menu est un composant client). */
export default function Header() {
  return (
    <header className="site-header">
      <div className="head">
        <Logo />

        {/* Sur une adresse variable, l'adresse n'est connue qu'à la visite :
            Suspense est requis par Next.js 16 (Cache Components). */}
        <Suspense fallback={<MenuPrincipal />}>
          <NavLinks />
        </Suspense>
      </div>
    </header>
  );
}
