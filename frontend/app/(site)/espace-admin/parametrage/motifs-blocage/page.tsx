import type { Metadata } from "next";
import Link from "next/link";
import EditeurMotifs from "@/components/admin/EditeurMotifs";

export const metadata: Metadata = {
  title: "Motifs d'un créneau bloqué",
};

export default function MotifsBlocagePage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Motifs d&apos;un créneau bloqué</h2>
      <EditeurMotifs liste="blocage" />
    </>
  );
}
