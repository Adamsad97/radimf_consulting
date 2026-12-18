import type { Metadata } from "next";
import Link from "next/link";
import DocumentsAcceptes from "@/components/admin/DocumentsAcceptes";

export const metadata: Metadata = {
  title: "Documents acceptés",
};

export default function DocumentsAcceptesPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Documents acceptés</h2>
      <DocumentsAcceptes />
    </>
  );
}
