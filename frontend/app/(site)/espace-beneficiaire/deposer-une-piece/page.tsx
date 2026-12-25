import type { Metadata } from "next";
import { Suspense } from "react";
import DepositContent from "@/components/my-case-files/DepositContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Déposer une pièce",
};

export default function DepositPage() {
  return (
    <>
      <h2>Déposer une pièce</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <DepositContent />
      </Suspense>
    </>
  );
}
