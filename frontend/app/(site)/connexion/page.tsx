import type { Metadata } from "next";
import { Suspense } from "react";
import FormConnexion from "@/components/connexion/FormConnexion";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Connexion à mon espace",
  description: "Connectez-vous à votre espace RADIMF pour suivre vos rendez-vous, vos démarches et vos échanges.",
};

export default function ConnexionPage() {
  return (
    <>
      <Bandeau surtitre="Espace bénéficiaire" titre="Connexion à mon espace">
        Suivez vos rendez-vous, vos démarches et vos échanges avec RADIMF.
      </Bandeau>
      <div className="section">
        <div className="wrap connexion">
          <div className="card">
            <h2>Se connecter</h2>
            {/* Le formulaire lit l'adresse de retour : Suspense requis par Next.js 16. */}
            <Suspense fallback={<Message type="info">Chargement…</Message>}>
              <FormConnexion porte="beneficiaire" libelleIdentifiant="Adresse e-mail ou numéro de téléphone"
                exempleIdentifiant="nom@exemple.fr ou 06 XX XX XX XX" />
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
