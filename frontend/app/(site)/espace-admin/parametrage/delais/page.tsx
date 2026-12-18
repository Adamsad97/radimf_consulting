import type { Metadata } from "next";
import Link from "next/link";
import DelaisPlateforme from "@/components/admin/DelaisPlateforme";

export const metadata: Metadata = {
  title: "Délais",
};

export default function DelaisPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Délais</h2>
      <DelaisPlateforme />
    </>
  );
}
