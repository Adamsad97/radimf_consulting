import type { Metadata } from "next";
import { Suspense } from "react";
import FormConnexion from "@/components/connexion/FormConnexion";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Connexion du personnel",
  // Page réservée au personnel : pas d'indexation par les moteurs de recherche.
  robots: { index: false, follow: false },
};

export default function ConnexionProPage() {
  return (
    <>
      <Bandeau surtitre="Personnel RADIMF" titre="Connexion du personnel">
        Réservée aux agents et aux administrateurs : chacun accède uniquement à l&apos;espace de son rôle.
      </Bandeau>
      <div className="section">
        <div className="wrap connexion">
          <div className="card">
            <h2>Se connecter</h2>
            <Suspense fallback={<Message type="info">Chargement…</Message>}>
              <FormConnexion porte="personnel" libelleIdentifiant="Identifiant (code personnel)" exempleIdentifiant="12345678D" />
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
