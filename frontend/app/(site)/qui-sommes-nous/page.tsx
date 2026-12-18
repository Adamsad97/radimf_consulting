import type { Metadata } from "next";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Qui sommes-nous ?",
  description: "RADIMF, basée à Poitiers, accompagne partout en France : une approche humaine, sociale et interculturelle, dans le respect de l'autonomie de chacun.",
};

const valeurs = [
  { title: "Humanité", text: "Respect, dignité et considération." },
  {
    title: "Confidentialité",
    text: "Protection des informations personnelles.",
  },
  { title: "Autonomie", text: "Des repères pour agir à son rythme." },
];

export default function QuiSommesNousPage() {
  return (
    <>
      <Bandeau surtitre="Notre identité" titre="Qui sommes-nous ?">
        Une entreprise de proximité à dimension humaine, sociale et interculturelle.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          <h2>Notre histoire, notre mission</h2>
          <p>
            RADIMF s&apos;inscrit dans une démarche de transmission,
            d&apos;écoute et de rapprochement entre les personnes, les
            organisations et les institutions. Le projet s&apos;appuie sur une
            expérience de parcours interculturel et sur la volonté de rendre
            les démarches plus compréhensibles.
          </p>
          <div className="cards cards-3">
            {valeurs.map((item) => (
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
