import type { Metadata } from "next";
import { Suspense } from "react";
import SignedInContent from "@/components/authentication/SignedInContent";
import TestimonialManagement from "@/components/testimonials/TestimonialManagement";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Témoignages",
};

export default function TestimonialsPage() {
  return (
    <>
      <h2>Témoignages</h2>
      <Suspense fallback={<Message type="info">Chargement des témoignages…</Message>}>
        <SignedInContent signInPath="/connexion-pro">
          <TestimonialManagement />
        </SignedInContent>
      </Suspense>
    </>
  );
}
