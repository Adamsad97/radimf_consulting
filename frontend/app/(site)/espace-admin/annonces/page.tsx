import type { Metadata } from "next";
import { Suspense } from "react";
import AnnouncementManagement from "@/components/announcements/AnnouncementManagement";
import SignedInContent from "@/components/authentication/SignedInContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Annonces",
};

export default function AnnouncementsPage() {
  return (
    <>
      <h2>Annonces</h2>
      <Suspense fallback={<Message type="info">Chargement des annonces…</Message>}>
        <SignedInContent signInPath="/connexion-pro">
          <AnnouncementManagement />
        </SignedInContent>
      </Suspense>
    </>
  );
}
