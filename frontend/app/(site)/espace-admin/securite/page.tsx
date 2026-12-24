import type { Metadata } from "next";
import { Suspense } from "react";
import SecuritySettings from "@/components/security/SecuritySettings";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Sécurité",
};

export default function AdministratorSecurityPage() {
  return (
    <>
      <h2>Sécurité</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <SecuritySettings signInPath="/connexion-pro" />
      </Suspense>
    </>
  );
}
