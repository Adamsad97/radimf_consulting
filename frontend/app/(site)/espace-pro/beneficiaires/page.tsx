import type { Metadata } from "next";
import { Suspense } from "react";
import SignedInContent from "@/components/authentication/SignedInContent";
import BeneficiarySearch from "@/components/beneficiaries/BeneficiarySearch";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Bénéficiaires",
};

export default function BeneficiariesPage() {
  return (
    <>
      <h2>Bénéficiaires</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <SignedInContent signInPath="/connexion-pro">
          <BeneficiarySearch />
        </SignedInContent>
      </Suspense>
    </>
  );
}
