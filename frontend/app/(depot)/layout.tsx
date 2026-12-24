import type { Metadata } from "next";
import Footer from "@/components/layout/Footer";
import Logo from "@/components/layout/Logo";

/** Espace privé : jamais dans les moteurs de recherche. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Mise en page épurée du lien d'envoi sécurisé : logo et pied de page,
 * sans le menu du site, pour que la personne reste concentrée sur l'envoi.
 */
export default function DepotLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#contenu" className="lien-evitement">Aller au contenu</a>
      <header className="site-header">
        <div className="head">
          <Logo />
        </div>
      </header>
      <main id="contenu">{children}</main>
      <Footer />
    </>
  );
}
