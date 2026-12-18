"use client";

import { useRouter } from "next/navigation";
import NouveauBeneficiaire from "@/components/beneficiaires/NouveauBeneficiaire";
import { agentsAffectables } from "@/lib/affectations";
import { ajouterBeneficiaire } from "@/lib/affectations-memoire";
import { nomCompte } from "@/lib/comptes";

/**
 * Espace administrateur : création d'un bénéficiaire qui n'est pas encore
 * dans la base, confié à un agent actif ou laissé non affecté (affectation plus tard).
 */
export default function NouveauBeneficiaireAffecte() {
  const router = useRouter();
  const agents = agentsAffectables()
    .filter((agent) => agent.actif)
    .map((agent) => ({ id: agent.id, nom: nomCompte(agent) }));

  return (
    <NouveauBeneficiaire
      agents={agents}
      onCree={(fiche) => {
        // Seul l'identifiant de la fiche passe dans l'adresse, jamais le nom.
        const params = new URLSearchParams({
          cree: ajouterBeneficiaire(fiche, fiche.agentId || null),
          ...(fiche.agentId ? { vers: fiche.agentId } : {}),
          ...(fiche.invitation !== "aucune" ? { invitation: fiche.invitation } : {}),
        });
        router.push(`/espace-admin/affectations?${params}`);
      }}
    />
  );
}
