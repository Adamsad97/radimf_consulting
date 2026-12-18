import type { Metadata } from "next";
import Statistiques from "@/components/admin/Statistiques";

export const metadata: Metadata = {
  title: "Statistiques",
};

export default function StatistiquesPage() {
  return (
    <>
      <h2>Statistiques</h2>
      <Statistiques />
    </>
  );
}
