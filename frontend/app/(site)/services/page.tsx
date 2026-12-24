import type { Metadata } from "next";
import Bandeau from "@/components/ui/Bandeau";
import Pictogramme from "@/components/icones/Pictogramme";

export const metadata: Metadata = {
  title: "Nos services",
  description: "Information, orientation, accompagnement administratif et social, médiation interculturelle et consulting : les prestations de RADIMF, depuis Poitiers et partout en France.",
};

const services = [
  {
    icone: "liste",
    title: "Accompagnement administratif",
    text: "Compréhension des courriers, aide à l'organisation des pièces, démarches numériques et préparation de rendez-vous.",
  },
  {
    icone: "boussole",
    title: "Information et orientation sociale",
    text: "Écoute, clarification du besoin, information générale et orientation vers les organismes compétents.",
  },
  {
    icone: "globe",
    title: "Médiation interculturelle",
    text: "Facilitation des échanges, prévention des incompréhensions et sensibilisation des équipes.",
  },
  {
    icone: "hausse",
    title: "Conseil et consulting",
    text: "Appui à la structuration de projets, à l'organisation et à la préparation d'actions collectives.",
  },
] as const;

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
                <span className="symbol"><Pictogramme nom={item.icone} className="symbol-trace" /></span>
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
