import type { Metadata } from "next";
import ListeDossiersAgent from "@/components/dossiers/ListeDossiersAgent";

export const metadata: Metadata = {
  title: "Dossiers",
};

export default function DossiersPage() {
  return (
    <>
      <h2>Dossiers</h2>
      <ListeDossiersAgent />
    </>
  );
}
