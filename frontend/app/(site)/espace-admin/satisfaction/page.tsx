import type { Metadata } from "next";
import Satisfaction from "@/components/admin/Satisfaction";

export const metadata: Metadata = {
  title: "Satisfaction",
};

export default function SatisfactionPage() {
  return (
    <>
      <h2>Satisfaction</h2>
      <Satisfaction />
    </>
  );
}
