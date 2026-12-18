import type { Metadata } from "next";
import Link from "next/link";
import ProgrammerRdv from "@/components/agenda/ProgrammerRdv";

export const metadata: Metadata = {
  title: "Programmer un rendez-vous",
};

export default function ProgrammerRdvPage() {
  return (
    <>
      <Link href="/espace-pro/agendas" className="retour">
        ← Agenda
      </Link>
      <h2>Programmer un rendez-vous</h2>
      <ProgrammerRdv />
    </>
  );
}
