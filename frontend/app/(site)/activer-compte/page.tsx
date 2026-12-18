import type { Metadata } from "next";
import { Suspense } from "react";
import PageLien from "@/components/connexion/PageLien";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Activer mon compte",
  robots: { index: false, follow: false },
};

/** Page ouverte depuis l'invitation reçue par e-mail. Le lien est lu dans <Suspense> (Next.js 16). */
export default function ActiverComptePage({ searchParams }: PageProps<"/activer-compte">) {
  return (
    <>
      <Bandeau surtitre="Votre compte RADIMF" titre="Activer mon compte">
        Choisissez votre mot de passe pour accéder à votre espace.
      </Bandeau>
      <div className="section">
        <div className="wrap connexion">
          <div className="card">
            <Suspense fallback={<Message type="info">Vérification du lien…</Message>}>
              {searchParams.then(({ jeton }) => (
                <PageLien type="invitation" jeton={typeof jeton === "string" ? jeton : undefined} />
              ))}
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
