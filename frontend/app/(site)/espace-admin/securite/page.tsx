import type { Metadata } from "next";
import { Suspense } from "react";
import AppareilsConnectes from "@/components/securite/AppareilsConnectes";
import ConnexionsPersonnel from "@/components/securite/ConnexionsPersonnel";
import ReglageDoubleAuthentification from "@/components/securite/ReglageDoubleAuthentification";

export const metadata: Metadata = {
  title: "Sécurité",
};

/** Administrateur connecté (démonstration). TODO : identifiant lu dans la session. */
const ADMIN_CONNECTE = "admin-1";

export default function SecuriteAdminPage() {
  return (
    <>
      <h2>Sécurité</h2>
      <h3>Double authentification</h3>
      <Suspense>
        <ReglageDoubleAuthentification compteId={ADMIN_CONNECTE} role="admin" auteur="Vous" />
      </Suspense>
      <h3 className="section-titre">Mes appareils connectés</h3>
      <AppareilsConnectes compteId={ADMIN_CONNECTE} auteur="Vous" role="admin" />
      <h3 className="section-titre">Connexions du personnel</h3>
      <ConnexionsPersonnel />
    </>
  );
}
