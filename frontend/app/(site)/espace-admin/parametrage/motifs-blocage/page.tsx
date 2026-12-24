import type { Metadata } from "next";
import EditeurMotifs from "@/components/admin/EditeurMotifs";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Motifs d'un créneau bloqué",
};

export default function MotifsBlocagePage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Motifs d&apos;un créneau bloqué</h2>
      <EditeurMotifs liste="blocage" />
    </>
  );
}
