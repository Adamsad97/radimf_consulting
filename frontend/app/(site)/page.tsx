import Link from "next/link";
import { Suspense } from "react";
import CheminRadimf from "@/components/accueil/CheminRadimf";
import FicheEntreprise from "@/components/accueil/FicheEntreprise";
import Pictogramme from "@/components/icones/Pictogramme";
import PublicTestimonials from "@/components/testimonials/PublicTestimonials";

const engagements = [
  {
    icone: "document",
    title: "Accompagnement",
    text: "Comprendre les démarches et organiser les dossiers.",
  },
  {
    icone: "boussole",
    title: "Orientation sociale",
    text: "Identifier les ressources et les bons interlocuteurs.",
  },
  {
    icone: "globe",
    title: "Médiation",
    text: "Faciliter le dialogue interculturel.",
  },
  {
    icone: "mallette",
    title: "Consulting",
    text: "Structurer les projets des organisations.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <FicheEntreprise />
      {/* Bandeau principal */}
      <div className="hero">
        <div className="wrap">
          <div>
            <div className="eyebrow">RADIMF · Services & Consulting</div>
            <h1 className="titre-reflet">Le bon chemin ensemble.</h1>
            <p className="lead">
              Information, orientation, accompagnement administratif et social,
              médiation interculturelle et consulting, depuis Poitiers et
              partout en France.
            </p>
            <Link href="/contact" className="btn">
              Prendre contact
            </Link>
            <Link href="/services" className="btn btn-secondary">
              Découvrir nos services
            </Link>
          </div>
          <CheminRadimf />
        </div>
      </div>

      {/* Notre engagement */}
      <div className="section">
        <div className="wrap">
          <span className="eyebrow">Notre engagement</span>
          <h2>Comprendre. Orienter. Accompagner. Relier.</h2>
          <p className="lead">
            RADIMF propose un accompagnement humain, accessible et
            professionnel, dans le respect de l&apos;autonomie et de la
            confidentialité de chacun.
          </p>
          <div className="cards">
            {engagements.map((item) => (
              <div key={item.title} className="card">
                <span className="symbol"><Pictogramme nom={item.icone} className="symbol-trace" /></span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Suspense>
        <PublicTestimonials />
      </Suspense>

      {/* Appel à l'action */}
      <div className="band">
        <div className="wrap">
          <div>
            <h2>Chaque situation mérite une écoute attentive.</h2>
            <p>
              Particuliers, familles, associations, entreprises et institutions :
              parlons de vos besoins.
            </p>
          </div>
          <Link href="/contact" className="btn">
            Nous contacter
          </Link>
        </div>
      </div>
    </>
  );
}
