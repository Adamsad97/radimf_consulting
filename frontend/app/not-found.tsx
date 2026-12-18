import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Page introuvable",
};

/**
 * Page 404 : affichée pour toute adresse qui ne correspond à aucune page.
 * Elle est rendue sous la mise en page racine, d'où l'en-tête et le pied de page ajoutés ici.
 */
export default function NotFound() {
  return (
    <>
      <a href="#contenu" className="lien-evitement">Aller au contenu</a>
      <Header />
      <main id="contenu">
        <Bandeau surtitre="Erreur 404" titre="Page introuvable">
          La page que vous cherchez n&apos;existe pas ou a été déplacée.
        </Bandeau>

        <div className="section">
          <div className="wrap">
            <h2>Que souhaitez-vous faire ?</h2>
            <Link href="/" className="btn">
              Retour à l&apos;accueil
            </Link>
            <Link href="/rendez-vous" className="btn btn-outline">
              Prendre rendez-vous
            </Link>
            <Link href="/contact" className="btn btn-outline">
              Nous contacter
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
