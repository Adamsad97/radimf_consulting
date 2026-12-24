import type { Metadata } from "next";
import EditeurMotifs from "@/components/admin/EditeurMotifs";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Motifs d'annulation d'un rendez-vous",
};

export default function MotifsAnnulationPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Motifs d&apos;annulation d&apos;un rendez-vous</h2>
      <EditeurMotifs liste="annulation" />
    </>
  );
}
