import Header from "@/components/layout/Header";
import { Suspense } from "react";
import CurrentAnnouncements from "@/components/announcements/CurrentAnnouncements";
import Footer from "@/components/layout/Footer";

/** Mise en page des pages publiques : en-tête, contenu, pied de page. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#contenu" className="lien-evitement">Aller au contenu</a>
      <Header />
      {/* Lues dans l'API à chaque visite : Suspense est requis par Next.js 16 (Cache Components). */}
      <Suspense>
        <CurrentAnnouncements />
      </Suspense>
      <main id="contenu">{children}</main>
      <Footer />
    </>
  );
}
