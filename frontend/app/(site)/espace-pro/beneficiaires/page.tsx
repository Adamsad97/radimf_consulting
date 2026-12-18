import type { Metadata } from "next";
import RechercheFiches from "@/components/beneficiaires/RechercheFiches";

export const metadata: Metadata = {
  title: "Bénéficiaires",
};

export default function BeneficiairesPage() {
  return (
    <>
      <h2>Bénéficiaires</h2>
      <RechercheFiches />
    </>
  );
}
