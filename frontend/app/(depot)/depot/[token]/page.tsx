import type { Metadata } from "next";
import { Suspense } from "react";
import UploadLinkContent from "@/components/upload-link/UploadLinkContent";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Envoi sécurisé de documents",
  // Page personnelle : elle ne doit pas apparaître dans les moteurs de recherche.
  robots: { index: false, follow: false },
  // L'adresse contient le jeton du lien : elle n'est transmise à aucun autre site.
  referrer: "no-referrer",
};

/** Lien d'envoi sécurisé (personne sans compte). Le jeton n'est connu qu'à la requête : il est lu dans <Suspense> (Next.js 16). */
export default function UploadLinkPage({ params }: PageProps<"/depot/[token]">) {
  return (
    <>
      <Bandeau surtitre="Envoi sécurisé" titre="Transmettre vos documents">
        Envoyez à RADIMF les pièces demandées pour votre dossier.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          <Suspense fallback={<p className="hint">Vérification du lien…</p>}>
            {params.then(({ token }) => <UploadLinkContent token={decodeURIComponent(token)} />)}
          </Suspense>
        </div>
      </div>
    </>
  );
}
