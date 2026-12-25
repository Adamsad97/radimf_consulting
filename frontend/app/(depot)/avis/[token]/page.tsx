import type { Metadata } from "next";
import { Suspense } from "react";
import SurveyByLinkContent from "@/components/satisfaction/SurveyByLinkContent";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Votre avis",
  // Page personnelle : elle ne doit pas apparaître dans les moteurs de recherche.
  robots: { index: false, follow: false },
  // L'adresse contient le jeton du lien : elle n'est transmise à aucun autre site.
  referrer: "no-referrer",
};

/** Questionnaire de satisfaction ouvert par le lien reçu par e-mail (sans compte). Jeton lu dans <Suspense> (Next.js 16). */
export default function SurveyByLinkPage({ params }: PageProps<"/avis/[token]">) {
  return (
    <>
      <Bandeau surtitre="Votre avis" titre="Comment s'est passé votre accompagnement ?">
        Une minute suffit : vos réponses nous aident à améliorer notre accueil.
      </Bandeau>
      <div className="section">
        <div className="wrap">
          <Suspense fallback={<p className="hint">Vérification du lien…</p>}>
            {params.then(({ token }) => <SurveyByLinkContent token={decodeURIComponent(token)} />)}
          </Suspense>
        </div>
      </div>
    </>
  );
}
