"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import BandeauAnnonce from "@/components/annonces/BandeauAnnonce";
import { annoncesVisibles, type PublicAnnonce } from "@/lib/annonces";
import { useAnnonces } from "@/lib/annonces-memoire";
import { useAujourdhui } from "@/lib/aujourdhui";

/** Public de la page : espace bénéficiaire, espaces du personnel, ou site public (null : seulement « tout le monde »). */
function publicDeLaPage(chemin: string): PublicAnnonce | null {
  if (chemin.startsWith("/espace-beneficiaire")) return "beneficiaires";
  if (chemin.startsWith("/espace-pro") || chemin.startsWith("/espace-admin")) return "personnel";
  return null;
}

/** Annonces en cours pour la page affichée, sous l'en-tête ; chacune peut être fermée pour la visite. */
export default function BandeauAnnonces() {
  const chemin = usePathname();
  const aujourdhui = useAujourdhui();
  const annonces = useAnnonces();
  const [fermees, setFermees] = useState<string[]>([]);
  if (!aujourdhui) return null;
  const visibles = annoncesVisibles(annonces, publicDeLaPage(chemin), aujourdhui).filter((annonce) => !fermees.includes(annonce.id));
  if (visibles.length === 0) return null;
  return (
    <aside className="annonces" aria-label="Annonces">
      {visibles.map((annonce) => (
        <BandeauAnnonce key={annonce.id} annonce={annonce} onFermer={() => setFermees([...fermees, annonce.id])} />
      ))}
    </aside>
  );
}
