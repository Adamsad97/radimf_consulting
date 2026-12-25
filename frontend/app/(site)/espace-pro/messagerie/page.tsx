import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffMessagingContent } from "@/components/messaging/MessagingContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Messagerie",
};

export default function MessagingPage() {
  return (
    <>
      <h2>Messagerie</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <StaffMessagingContent />
      </Suspense>
    </>
  );
}
