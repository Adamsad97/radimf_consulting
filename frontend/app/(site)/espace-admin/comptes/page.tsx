import type { Metadata } from "next";
import ComptesAgents from "@/components/admin/ComptesAgents";

export const metadata: Metadata = {
  title: "Comptes et droits",
};

export default function ComptesEtDroitsPage() {
  return (
    <>
      <h2>Comptes et droits</h2>
      <ComptesAgents />
    </>
  );
}
