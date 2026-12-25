import type { Metadata } from "next";
import { Suspense } from "react";
import SignedInContent from "@/components/authentication/SignedInContent";
import NotificationList from "@/components/notifications/NotificationList";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Notifications",
};

export default function NotificationsPage() {
  return (
    <>
      <h2>Notifications</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <SignedInContent signInPath="/connexion-pro">
          <NotificationList />
        </SignedInContent>
      </Suspense>
    </>
  );
}
