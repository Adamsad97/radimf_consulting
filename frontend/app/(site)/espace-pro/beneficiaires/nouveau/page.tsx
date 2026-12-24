import type { Metadata } from "next";
import NouveauBeneficiaire from "@/components/beneficiaires/NouveauBeneficiaire";
import { agents, nomAgent } from "@/lib/agenda";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Nouveau bénéficiaire",
};

export default function NouveauBeneficiairePage() {
  return (
    <>
      <LienRetour href="/espace-pro/beneficiaires">Bénéficiaires</LienRetour>
      <h2>Nouveau bénéficiaire</h2>
      {/* Affectation facultative : « Vous », un collègue, ou plus tard. */}
      <NouveauBeneficiaire agents={agents.map((agent) => ({ id: agent.id, nom: nomAgent(agent.id) }))} />
    </>
  );
}
