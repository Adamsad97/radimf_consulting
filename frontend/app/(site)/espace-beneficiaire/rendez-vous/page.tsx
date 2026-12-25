import type { Metadata } from "next";
import { Suspense } from "react";
import MyAppointmentsContent from "@/components/my-appointments/MyAppointmentsContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Mes rendez-vous",
};

export default function MyAppointmentsPage() {
  return (
    <>
      <h2>Mes rendez-vous</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <MyAppointmentsContent />
      </Suspense>
    </>
  );
}
