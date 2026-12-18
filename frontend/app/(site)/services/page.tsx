import type { Metadata } from "next";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Nos services",
  description: "Information, orientation, accompagnement administratif et social, médiation interculturelle et consulting : les prestations de RADIMF, depuis Poitiers et partout en France.",
};

const services = [
  {
    symbol: "📋",
    title: "Accompagnement administratif",
    text: "Compréhension des courriers, aide à l'organisation des pièces, démarches numériques et préparation de rendez-vous.",
  },
  {
    symbol: "🧭",
    title: "Information et orientation sociale",
    text: "Écoute, clarification du besoin, information générale et orientation vers les organismes compétents.",
  },
  {
    symbol: "🌐",
    title: "Médiation interculturelle",
    text: "Facilitation des échanges, prévention des incompréhensions et sensibilisation des équipes.",
  },
  {
    symbol: "📈",
    title: "Conseil et consulting",
    text: "Appui à la structuration de projets, à l'organisation et à la préparation d'actions collectives.",
  },
];

export default function ServicesPage() {
  return (
    <>
      <Bandeau surtitre="Nos interventions" titre="Nos services">
        Des prestations adaptées à la situation de chaque personne et aux objectifs de chaque organisation.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          {/* Titre pour les lecteurs d'écran : relie le titre de la page aux titres des cartes. */}
          <h2 className="texte-masque">Nos prestations</h2>
          <div className="cards cards-2">
            {services.map((item) => (
              <div key={item.title} className="card">
                <div className="symbol">{item.symbol}</div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
          <p className="note note-top-wide">
            RADIMF ne se substitue pas aux professionnels du droit, aux
            travailleurs sociaux ni aux services administratifs compétents.
          </p>
        </div>
      </div>
    </>
  );
}
