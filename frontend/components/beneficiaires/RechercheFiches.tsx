"use client";

import { useRouter } from "next/navigation";
import RechercheBeneficiaire from "@/components/beneficiaires/RechercheBeneficiaire";
import { memoriserPreRemplissage } from "@/lib/pre-remplissage";

/** Recherche de la liste des bénéficiaires : un résultat ouvre la fiche. */
export default function RechercheFiches() {
  const router = useRouter();
  return (
    <RechercheBeneficiaire
      lienResultat={(id) => `/espace-pro/beneficiaires/${id}`}
      onNouveau={(preRemplissage) => {
        // Le texte recherché pré-remplit la création.
        memoriserPreRemplissage(preRemplissage);
        router.push("/espace-pro/beneficiaires/nouveau");
      }}
    />
  );
}
