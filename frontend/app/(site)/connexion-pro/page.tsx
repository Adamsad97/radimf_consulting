import type { Metadata } from "next";
import { Suspense } from "react";
import SignInForm from "@/components/authentication/SignInForm";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Connexion du personnel",
  // Page réservée au personnel : pas d'indexation par les moteurs de recherche.
  robots: { index: false, follow: false },
};

export default function StaffSignInPage() {
  return (
    <>
      <Bandeau surtitre="Personnel RADIMF" titre="Connexion du personnel">
        Réservée aux agents et aux administrateurs : chacun accède uniquement à l&apos;espace de son rôle.
      </Bandeau>
      <div className="section">
        <div className="wrap sign-in-page">
          <div className="card">
            <h2>Se connecter</h2>
            <Suspense fallback={<Message type="info">Chargement…</Message>}>
              <SignInForm audience="staff" identifierLabel="Identifiant (code personnel)" identifierExample="12345678D" />
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
