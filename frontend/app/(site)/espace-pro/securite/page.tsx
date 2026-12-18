import type { Metadata } from "next";
import { Suspense } from "react";
import AppareilsConnectes from "@/components/securite/AppareilsConnectes";
import ReglageDoubleAuthentification from "@/components/securite/ReglageDoubleAuthentification";
import { AGENT_CONNECTE, nomAgentDossier } from "@/lib/dossiers-agent";

export const metadata: Metadata = {
  title: "Sécurité",
};

export default function SecuriteAgentPage() {
  return (
    <>
      <h2>Sécurité</h2>
      <h3>Double authentification</h3>
      <Suspense>
        <ReglageDoubleAuthentification compteId={AGENT_CONNECTE} role="agent" auteur={nomAgentDossier(AGENT_CONNECTE)} />
      </Suspense>
      <h3 className="section-titre">Appareils connectés</h3>
      <AppareilsConnectes compteId={AGENT_CONNECTE} auteur={nomAgentDossier(AGENT_CONNECTE)} role="agent" />
    </>
  );
}
