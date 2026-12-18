import type { Metadata } from "next";
import { Suspense } from "react";
import AppareilsConnectes from "@/components/securite/AppareilsConnectes";
import ReglageDoubleAuthentification from "@/components/securite/ReglageDoubleAuthentification";
import { BENEFICIAIRE_CONNECTE, nomParticipant } from "@/lib/ateliers";

export const metadata: Metadata = {
  title: "Sécurité",
};

export default function SecuriteBeneficiairePage() {
  return (
    <>
      <h2>Sécurité</h2>
      <h3>Double authentification</h3>
      <Suspense>
        <ReglageDoubleAuthentification compteId={BENEFICIAIRE_CONNECTE.id} role="beneficiaire" auteur={nomParticipant(BENEFICIAIRE_CONNECTE)} />
      </Suspense>
      <h3 className="section-titre">Appareils connectés</h3>
      <AppareilsConnectes compteId={BENEFICIAIRE_CONNECTE.id} auteur={nomParticipant(BENEFICIAIRE_CONNECTE)} role="beneficiaire" />
    </>
  );
}
