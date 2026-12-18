import type { Metadata } from "next";
import RendezVousForm from "@/components/rendez-vous/RendezVousForm";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Prendre rendez-vous",
  description: "Prenez rendez-vous en ligne avec RADIMF : choisissez le type de consultation et un créneau disponible, confirmé immédiatement.",
};

export default function RendezVousPage() {
  return (
    <>
      <Bandeau surtitre="Rendez-vous" titre="Prendre rendez-vous">
        Choisissez le type de consultation et un créneau disponible.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          <RendezVousForm />
        </div>
      </div>
    </>
  );
}
