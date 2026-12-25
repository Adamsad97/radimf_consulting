import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import MyDocumentsContent from "@/components/my-case-files/MyDocumentsContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Mes documents",
};

export default function MyDocumentsPage() {
  return (
    <>
      <h2>Mes documents</h2>
      <Suspense fallback={<Message type="info">Chargement de vos documents…</Message>}>
        <MyDocumentsContent />
      </Suspense>
      <Link href="/espace-beneficiaire/deposer-une-piece" className="btn">
        Déposer une pièce
      </Link>
    </>
  );
}
