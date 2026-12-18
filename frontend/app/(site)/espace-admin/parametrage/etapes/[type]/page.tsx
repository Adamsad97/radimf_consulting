import type { Metadata } from "next";
import { Suspense } from "react";
import ModeleTypeDossier from "@/components/admin/ModeleTypeDossier";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Étapes d'un type de dossier",
};

/** Un type de dossier et ses étapes. Lecture du type dans <Suspense> (Next.js 16). */
export default function TypeDossierPage({ params }: PageProps<"/espace-admin/parametrage/etapes/[type]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement…</Message>}>
      {params.then(({ type }) => (
        // Une page neuve pour chaque type (aucune saisie ne passe d'un type à l'autre).
        <ModeleTypeDossier key={type} typeId={decodeURIComponent(type)} />
      ))}
    </Suspense>
  );
}
