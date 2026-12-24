import type { Metadata } from "next";
import EditeurMotifs from "@/components/admin/EditeurMotifs";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Motifs de refus d'une pièce",
};

export default function MotifsRefusPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Motifs de refus d&apos;une pièce</h2>
      <EditeurMotifs liste="refus" />
    </>
  );
}
