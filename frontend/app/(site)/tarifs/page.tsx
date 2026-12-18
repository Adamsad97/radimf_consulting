import type { Metadata } from "next";
import Bandeau from "@/components/ui/Bandeau";
import { libelleDuree, libellePrix, listePrestations } from "@/lib/prestations";

export const metadata: Metadata = {
  title: "Tarifs indicatifs",
  description: "Tarifs indicatifs des prestations de RADIMF, pour les particuliers et les organismes.",
};


export default function TarifsPage() {
  return (
    <>
      <Bandeau surtitre="Transparence" titre="Tarifs indicatifs">
        Des offres adaptées aux particuliers et aux organismes.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          {/* Titre pour les lecteurs d'écran : relie le titre de la page aux titres des cartes. */}
          <h2 className="texte-masque">Nos tarifs</h2>
          <div className="cards cards-3">
            {/* Prestations et tarifs définis par l'administrateur (espace administrateur › Paramétrage). */}
            {listePrestations().map((item) => (
              <div key={item.id} className="card">
                <h3>{item.titre}</h3>
                <div className="price">{libellePrix(item.prix)}</div>
                <p>
                  {libelleDuree(item.duree)} — {item.description}
                </p>
              </div>
            ))}
          </div>
          <p className="note note-top">
            Tarifs indicatifs, non contractuels. TVA, déplacements, conditions
            et prestations sur mesure à confirmer par devis.
          </p>
        </div>
      </div>
    </>
  );
}
