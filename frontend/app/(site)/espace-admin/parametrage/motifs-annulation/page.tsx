import type { Metadata } from "next";
import Link from "next/link";
import EditeurMotifs from "@/components/admin/EditeurMotifs";

export const metadata: Metadata = {
  title: "Motifs d'annulation d'un rendez-vous",
};

export default function MotifsAnnulationPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Motifs d&apos;annulation d&apos;un rendez-vous</h2>
      <EditeurMotifs liste="annulation" />
    </>
  );
}
