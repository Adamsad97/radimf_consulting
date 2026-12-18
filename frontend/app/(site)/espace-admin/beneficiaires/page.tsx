import type { Metadata } from "next";
import AnnuaireBeneficiaires from "@/components/admin/AnnuaireBeneficiaires";

export const metadata: Metadata = {
  title: "Bénéficiaires",
};

export default function AnnuairePage() {
  return (
    <>
      <h2>Bénéficiaires</h2>
      <AnnuaireBeneficiaires />
    </>
  );
}
