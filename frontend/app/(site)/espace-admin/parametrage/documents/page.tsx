import type { Metadata } from "next";
import DocumentsAcceptes from "@/components/admin/DocumentsAcceptes";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Documents acceptés",
};

export default function DocumentsAcceptesPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Documents acceptés</h2>
      <DocumentsAcceptes />
    </>
  );
}
