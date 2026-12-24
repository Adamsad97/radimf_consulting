import type { Metadata } from "next";
import { Suspense } from "react";
import AccountLinkContent from "@/components/authentication/AccountLinkContent";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Activer mon compte",
  robots: { index: false, follow: false },
};

/** Page ouverte depuis l'invitation reçue par e-mail. Le lien est lu dans <Suspense> (Next.js 16). */
export default function ActivateAccountPage({ searchParams }: PageProps<"/activer-compte">) {
  return (
    <>
      <Bandeau surtitre="Votre compte RADIMF" titre="Activer mon compte">
        Choisissez votre mot de passe pour accéder à votre espace.
      </Bandeau>
      <div className="section">
        <div className="wrap sign-in-page">
          <div className="card">
            <Suspense fallback={<Message type="info">Vérification du lien…</Message>}>
              {searchParams.then(({ jeton }) => (
                <AccountLinkContent purpose="invitation" token={typeof jeton === "string" ? jeton : undefined} />
              ))}
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
