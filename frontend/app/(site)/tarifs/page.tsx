import type { Metadata } from "next";
import { Suspense } from "react";
import PublicServiceOfferings from "@/components/service-offerings/PublicServiceOfferings";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Tarifs indicatifs",
  description: "Tarifs indicatifs des prestations de RADIMF, pour les particuliers et les organismes.",
};

export default function PricesPage() {
  return (
    <>
      <Bandeau surtitre="Transparence" titre="Tarifs indicatifs">
        Des offres adaptées aux particuliers et aux organismes.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          {/* Titre pour les lecteurs d'écran : relie le titre de la page aux titres des cartes. */}
          <h2 className="texte-masque">Nos tarifs</h2>
          <Suspense fallback={<Message type="info">Chargement des tarifs…</Message>}>
            <PublicServiceOfferings />
          </Suspense>
          <p className="note note-top">
            Tarifs indicatifs, non contractuels. TVA, déplacements, conditions
            et prestations sur mesure à confirmer par devis.
          </p>
        </div>
      </div>
    </>
  );
}
