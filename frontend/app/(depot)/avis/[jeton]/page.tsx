import type { Metadata } from "next";
import { Suspense } from "react";
import AvisParLien from "@/components/satisfaction/AvisParLien";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Votre avis",
  // Page personnelle : elle ne doit pas apparaître dans les moteurs de recherche.
  robots: { index: false, follow: false },
};

/** Questionnaire de satisfaction ouvert par le lien reçu par e-mail (sans compte). Jeton lu dans <Suspense> (Next.js 16). */
export default function AvisPage({ params }: PageProps<"/avis/[jeton]">) {
  return (
    <>
      <Bandeau surtitre="Votre avis" titre="Comment s'est passé votre accompagnement ?">
        Une minute suffit : vos réponses nous aident à améliorer notre accueil.
      </Bandeau>
      <div className="section">
        <div className="wrap">
          <Suspense fallback={<p className="hint">Vérification du lien…</p>}>
            {params.then(({ jeton }) => <AvisParLien jeton={decodeURIComponent(jeton)} />)}
          </Suspense>
        </div>
      </div>
    </>
  );
}
