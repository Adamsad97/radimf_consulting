import type { Metadata } from "next";
import ModeleTypeDossier from "@/components/admin/ModeleTypeDossier";

export const metadata: Metadata = {
  title: "Nouveau type de dossier",
};

export default function NouveauTypeDossierPage() {
  return <ModeleTypeDossier />;
}
