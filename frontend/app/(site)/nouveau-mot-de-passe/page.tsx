import type { Metadata } from "next";
import { Suspense } from "react";
import PageLien from "@/components/connexion/PageLien";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Nouveau mot de passe",
  robots: { index: false, follow: false },
};

/** Page ouverte depuis le lien « mot de passe oublié ». Le lien est lu dans <Suspense> (Next.js 16). */
export default function NouveauMotDePassePage({ searchParams }: PageProps<"/nouveau-mot-de-passe">) {
  return (
    <>
      <Bandeau surtitre="Votre compte RADIMF" titre="Nouveau mot de passe">
        Choisissez un nouveau mot de passe.
      </Bandeau>
      <div className="section">
        <div className="wrap connexion">
          <div className="card">
            <Suspense fallback={<Message type="info">Vérification du lien…</Message>}>
              {searchParams.then(({ jeton }) => (
                <PageLien type="reinitialisation" jeton={typeof jeton === "string" ? jeton : undefined} />
              ))}
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
