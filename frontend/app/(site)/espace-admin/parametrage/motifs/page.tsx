import type { Metadata } from "next";
import Link from "next/link";
import EditeurMotifs from "@/components/admin/EditeurMotifs";

export const metadata: Metadata = {
  title: "Motifs de refus d'une pièce",
};

export default function MotifsRefusPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Motifs de refus d&apos;une pièce</h2>
      <EditeurMotifs liste="refus" />
    </>
  );
}
