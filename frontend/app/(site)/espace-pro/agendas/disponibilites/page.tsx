import type { Metadata } from "next";
import Link from "next/link";
import Absences from "@/components/disponibilites/Absences";
import CreneauxBloques from "@/components/disponibilites/CreneauxBloques";
import SemaineType from "@/components/disponibilites/SemaineType";

export const metadata: Metadata = {
  title: "Mes disponibilités",
};

export default function DisponibilitesPage() {
  return (
    <>
      <Link href="/espace-pro/agendas" className="retour">
        ← Agenda
      </Link>
      <h2>Mes disponibilités</h2>

      <h3 className="section-titre">Semaine type</h3>
      <SemaineType />

      <h3 className="section-titre">Créneaux bloqués</h3>
      <CreneauxBloques />

      <h3 className="section-titre">Absences</h3>
      <Absences />
    </>
  );
}
