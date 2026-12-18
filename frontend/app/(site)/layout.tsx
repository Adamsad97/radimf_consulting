import Header from "@/components/layout/Header";
import { Suspense } from "react";
import BandeauAnnonces from "@/components/annonces/BandeauAnnonces";
import Footer from "@/components/layout/Footer";

/** Mise en page des pages publiques : en-tête, contenu, pied de page. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#contenu" className="lien-evitement">Aller au contenu</a>
      <Header />
      {/* Adresse lue dans le navigateur : Suspense est requis par Next.js 16 (Cache Components). */}
      <Suspense>
        <BandeauAnnonces />
      </Suspense>
      <main id="contenu">{children}</main>
      <Footer />
    </>
  );
}
