import type { Metadata } from "next";
import HorairesOuverture from "@/components/admin/HorairesOuverture";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Horaires d'ouverture",
};

export default function HorairesOuverturePage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Horaires d&apos;ouverture</h2>
      <HorairesOuverture />
    </>
  );
}
