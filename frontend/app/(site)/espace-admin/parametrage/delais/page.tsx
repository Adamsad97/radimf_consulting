import type { Metadata } from "next";
import DelaisPlateforme from "@/components/admin/DelaisPlateforme";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Délais",
};

export default function DelaisPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Délais</h2>
      <DelaisPlateforme />
    </>
  );
}
