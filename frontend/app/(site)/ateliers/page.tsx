import type { Metadata } from "next";
import Link from "next/link";
import ProchainesSessions from "@/components/ateliers/ProchainesSessions";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Ateliers et ressources",
  description: "Ateliers accessibles avec exemples concrets, exercices et cahiers de notes, pour gagner en autonomie dans ses démarches.",
};

const etapes = [
  {
    number: "01",
    title: "Je comprends",
    text: "Des explications claires et des repères utiles.",
  },
  {
    number: "02",
    title: "Je pratique",
    text: "Des mises en situation sur les démarches.",
  },
  {
    number: "03",
    title: "Je note",
    text: "Un cahier pour préparer les prochaines étapes.",
  },
];

export default function AteliersPage() {
  return (
    <>
      <Bandeau surtitre="Transmission & autonomie" titre="Ateliers et ressources">
        Des ateliers accessibles avec exemples concrets, exercices et cahiers de notes.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          {/* Titre pour les lecteurs d'écran : relie le titre de la page aux titres des cartes. */}
          <h2 className="texte-masque">Nos ateliers</h2>
          <div className="cards cards-3">
            {etapes.map((item) => (
              <div key={item.number} className="card">
                <span className="pill">{item.number}</span>
                <h3 className="pill-title">{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
          <p className="text-after-cards">
            Exemple d&apos;atelier : « Mes démarches administratives à Poitiers
            » — documents utiles, interlocuteurs, préparation de rendez-vous et
            protection des informations personnelles.
          </p>

          <h2 className="ateliers-section-titre">Prochaines sessions</h2>
          <ProchainesSessions />
          <p className="text-after-cards">
            Vous avez un compte ? Inscrivez-vous depuis <Link href="/espace-beneficiaire/ateliers">votre espace</Link> : vos coordonnées sont déjà remplies.
            Vous pouvez aussi vous inscrire par téléphone ou à l&apos;accueil de l&apos;agence.
          </p>
        </div>
      </div>
    </>
  );
}
