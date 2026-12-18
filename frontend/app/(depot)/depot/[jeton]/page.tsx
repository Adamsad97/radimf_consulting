import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import DepotSecurise from "@/components/depot/DepotSecurise";
import { trouverLienDepot, type StatutLien } from "@/lib/lien-depot";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Envoi sécurisé de documents",
  // Page personnelle : elle ne doit pas apparaître dans les moteurs de recherche.
  robots: { index: false, follow: false },
};

/**
 * Lien d'envoi sécurisé (personne sans compte).
 * Le jeton n'est connu qu'à la requête : sa lecture est placée dans <Suspense>
 * (règle Next.js 16 avec Cache Components).
 */
export default function DepotPage({ params }: PageProps<"/depot/[jeton]">) {
  return (
    <>
      <Bandeau surtitre="Envoi sécurisé" titre="Transmettre vos documents">
        Envoyez à RADIMF les pièces demandées pour votre dossier.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          <Suspense fallback={<p className="hint">Vérification du lien…</p>}>
            {params.then(({ jeton }) => (
              <ContenuLien jeton={jeton} />
            ))}
          </Suspense>
        </div>
      </div>
    </>
  );
}

function ContenuLien({ jeton }: { jeton: string }) {
  const lien = trouverLienDepot(decodeURIComponent(jeton));
  if (lien.statut !== "actif") return <LienInvalide statut={lien.statut} />;
  return <DepotSecurise lien={lien} />;
}

/** Message affiché quand le lien n'est pas utilisable. */
function LienInvalide({ statut }: { statut: StatutLien }) {
  const raison =
    statut === "expire"
      ? "Ce lien a expiré."
      : statut === "utilise"
        ? "Ce lien a déjà été utilisé : il ne permet qu'un seul envoi."
        : "Ce lien n'est pas valide.";

  return (
    <div className="booking">
      <h2>Lien indisponible</h2>
      <p>{raison}</p>
      <p>
        Contactez RADIMF pour recevoir un nouveau lien d&apos;envoi sécurisé.
      </p>
      <Link href="/contact" className="btn">
        Contacter RADIMF
      </Link>
    </div>
  );
}
