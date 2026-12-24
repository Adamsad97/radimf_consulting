import type { Metadata } from "next";
import { Suspense } from "react";
import ForgotPasswordForm from "@/components/authentication/ForgotPasswordForm";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  robots: { index: false, follow: false },
};

/** Demande d'un lien de réinitialisation (« ?pro=1 » : personnel, e-mail uniquement). */
export default function ForgotPasswordPage({ searchParams }: PageProps<"/mot-de-passe-oublie">) {
  return (
    <>
      <Bandeau surtitre="Votre compte RADIMF" titre="Mot de passe oublié">
        Recevez un lien pour choisir un nouveau mot de passe.
      </Bandeau>
      <div className="section">
        <div className="wrap sign-in-page">
          <div className="card">
            <h2>Recevoir un lien</h2>
            <Suspense fallback={<Message type="info">Chargement…</Message>}>
              {searchParams.then(({ pro }) => (
                <ForgotPasswordForm audience={pro === "1" ? "staff" : "beneficiary"} />
              ))}
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
