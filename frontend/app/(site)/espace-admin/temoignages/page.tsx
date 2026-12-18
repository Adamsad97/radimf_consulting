import type { Metadata } from "next";
import Temoignages from "@/components/admin/Temoignages";

export const metadata: Metadata = {
  title: "Témoignages",
};

export default function TemoignagesPage() {
  return (
    <>
      <h2>Témoignages</h2>
      <Temoignages />
    </>
  );
}
