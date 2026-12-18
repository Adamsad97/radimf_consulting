import type { Metadata } from "next";
import Link from "next/link";
import DocumentsDisponibles from "@/components/documents/DocumentsDisponibles";
import HistoriqueEnvois from "@/components/documents/HistoriqueEnvois";
import { documentsDisponibles, mesEnvois } from "@/lib/mes-documents";

export const metadata: Metadata = {
  title: "Mes documents",
};

export default function MesDocumentsPage() {
  return (
    <>
      <h2>Mes documents</h2>

      <h3>Documents de RADIMF</h3>
      <DocumentsDisponibles documents={documentsDisponibles()} />

      <h3 id="mes-envois" className="section-titre">
        Mes envois
      </h3>
      <p className="hint">
        Pour protéger vos informations, les documents envoyés ne peuvent plus être
        ouverts : seule la trace de l&apos;envoi est conservée.
      </p>
      <HistoriqueEnvois envois={mesEnvois()} />

      <Link href="/espace-beneficiaire/deposer-une-piece" className="btn">
        Déposer une pièce
      </Link>
    </>
  );
}
