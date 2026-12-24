import type { Metadata } from "next";
import { Suspense } from "react";
import SignInForm from "@/components/authentication/SignInForm";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Connexion à mon espace",
  description: "Connectez-vous à votre espace RADIMF pour suivre vos rendez-vous, vos démarches et vos échanges.",
};

export default function SignInPage() {
  return (
    <>
      <Bandeau surtitre="Espace bénéficiaire" titre="Connexion à mon espace">
        Suivez vos rendez-vous, vos démarches et vos échanges avec RADIMF.
      </Bandeau>
      <div className="section">
        <div className="wrap sign-in-page">
          <div className="card">
            <h2>Se connecter</h2>
            {/* Le formulaire lit l'adresse de retour : Suspense requis par Next.js 16. */}
            <Suspense fallback={<Message type="info">Chargement…</Message>}>
              <SignInForm audience="beneficiary" identifierLabel="Adresse e-mail ou numéro de téléphone"
                identifierExample="nom@exemple.fr ou 06 XX XX XX XX" />
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
