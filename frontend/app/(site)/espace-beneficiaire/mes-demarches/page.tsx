import type { Metadata } from "next";
import CarteDossier from "@/components/demarches/CarteDossier";
import Vide from "@/components/ui/Vide";
import { mesDossiers } from "@/lib/mes-dossiers";

export const metadata: Metadata = {
  title: "Mes démarches",
};

export default function MesDemarchesPage() {
  const dossiers = mesDossiers();
  return (
    <>
      <h2>Mes démarches</h2>
      {dossiers.length > 0 ? (
        <ul className="dossiers">
          {dossiers.map((dossier) => (
            <CarteDossier key={dossier.id} dossier={dossier} />
          ))}
        </ul>
      ) : (
        <Vide>Aucune démarche en cours.</Vide>
      )}
    </>
  );
}
