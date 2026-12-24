import type { Metadata } from "next";
import ProgrammerRdv from "@/components/agenda/ProgrammerRdv";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Programmer un rendez-vous",
};

export default function ProgrammerRdvPage() {
  return (
    <>
      <LienRetour href="/espace-pro/agendas">Agenda</LienRetour>
      <h2>Programmer un rendez-vous</h2>
      <ProgrammerRdv />
    </>
  );
}
