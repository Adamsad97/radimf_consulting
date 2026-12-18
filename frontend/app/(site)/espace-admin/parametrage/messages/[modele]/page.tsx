import type { Metadata } from "next";
import { Suspense } from "react";
import EditeurModele from "@/components/admin/EditeurModele";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Message automatique",
};

/** Un message automatique. Lecture du modèle dans <Suspense> (Next.js 16). */
export default function ModeleMessagePage({ params }: PageProps<"/espace-admin/parametrage/messages/[modele]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement…</Message>}>
      {params.then(({ modele }) => (
        <EditeurModele key={modele} modeleId={decodeURIComponent(modele)} />
      ))}
    </Suspense>
  );
}
