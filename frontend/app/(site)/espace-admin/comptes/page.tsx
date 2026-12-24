import type { Metadata } from "next";
import { Suspense } from "react";
import StaffAccounts from "@/components/staff-accounts/StaffAccounts";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Comptes et droits",
};

export default function StaffAccountsPage() {
  return (
    <>
      <h2>Comptes et droits</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <StaffAccounts />
      </Suspense>
    </>
  );
}
