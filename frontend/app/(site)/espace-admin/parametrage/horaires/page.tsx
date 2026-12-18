import type { Metadata } from "next";
import Link from "next/link";
import HorairesOuverture from "@/components/admin/HorairesOuverture";

export const metadata: Metadata = {
  title: "Horaires d'ouverture",
};

export default function HorairesOuverturePage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Horaires d&apos;ouverture</h2>
      <HorairesOuverture />
    </>
  );
}
