import type { Metadata } from "next";
import { Suspense } from "react";
import BookingContent from "@/components/booking/BookingContent";
import Bandeau from "@/components/ui/Bandeau";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Prendre rendez-vous",
  description: "Prenez rendez-vous en ligne avec RADIMF : choisissez le type de consultation et un créneau disponible, confirmé immédiatement.",
};

export default function BookingPage() {
  return (
    <>
      <Bandeau surtitre="Rendez-vous" titre="Prendre rendez-vous">
        Choisissez le type de consultation et un créneau disponible.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          <Suspense fallback={<Message type="info">Chargement…</Message>}>
            <BookingContent />
          </Suspense>
        </div>
      </div>
    </>
  );
}
