import type { Metadata } from "next";
import { Suspense } from "react";
import SignedInContent from "@/components/authentication/SignedInContent";
import NewBeneficiaryForm from "@/components/beneficiaries/NewBeneficiaryForm";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Nouveau bénéficiaire",
};

export default function NewBeneficiaryPage() {
  return (
    <>
      <LienRetour href="/espace-pro/beneficiaires">Bénéficiaires</LienRetour>
      <h2>Nouveau bénéficiaire</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <SignedInContent signInPath="/connexion-pro">
          <NewBeneficiaryForm />
        </SignedInContent>
      </Suspense>
    </>
  );
}
