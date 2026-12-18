import type { Metadata } from "next";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Nos publics",
  description: "Particuliers et familles, entreprises, associations, institutions et collectivités : RADIMF adapte son accompagnement à chaque public, partout en France.",
};

const publics = [
  {
    title: "Particuliers et familles",
    text: "Compréhension des démarches, aide numérique et orientation.",
  },
  {
    title: "Entreprises et entrepreneurs",
    text: "Conseil, organisation de projets et médiation interculturelle.",
  },
  {
    title: "Associations",
    text: "Ateliers, actions d'information et accompagnement de projets.",
  },
  {
    title: "Institutions et collectivités",
    text: "Actions de proximité, permanences, médiation et sensibilisation.",
  },
];

export default function NosPublicsPage() {
  return (
    <>
      <Bandeau surtitre="Pour qui ?" titre="Nos publics">
        Une approche adaptée aux particuliers comme aux structures partenaires.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          {/* Titre pour les lecteurs d'écran : relie le titre de la page aux titres des cartes. */}
          <h2 className="texte-masque">Les publics accompagnés</h2>
          <div className="cards cards-2">
            {publics.map((item) => (
              <div key={item.title} className="card">
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
