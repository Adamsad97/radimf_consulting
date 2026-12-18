import type { Metadata } from "next";
import MesAvis from "@/components/satisfaction/MesAvis";

export const metadata: Metadata = {
  title: "Donner mon avis",
};

export default function DonnerMonAvisPage() {
  return (
    <>
      <h2>Donner mon avis</h2>
      <MesAvis />
    </>
  );
}
