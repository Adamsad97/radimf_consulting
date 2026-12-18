import type { Metadata } from "next";
import Link from "next/link";
import NouveauBeneficiaire from "@/components/beneficiaires/NouveauBeneficiaire";
import { agents, nomAgent } from "@/lib/agenda";

export const metadata: Metadata = {
  title: "Nouveau bénéficiaire",
};

export default function NouveauBeneficiairePage() {
  return (
    <>
      <Link href="/espace-pro/beneficiaires" className="retour">
        ← Bénéficiaires
      </Link>
      <h2>Nouveau bénéficiaire</h2>
      {/* Affectation facultative : « Vous », un collègue, ou plus tard. */}
      <NouveauBeneficiaire agents={agents.map((agent) => ({ id: agent.id, nom: nomAgent(agent.id) }))} />
    </>
  );
}
