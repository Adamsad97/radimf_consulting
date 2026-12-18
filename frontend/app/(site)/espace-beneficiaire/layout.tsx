import type { Metadata } from "next";
import Espace from "@/components/layout/Espace";
import { menuBeneficiaire } from "@/lib/espaces";

/** Espace privé : jamais dans les moteurs de recherche. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Mise en page de l'espace bénéficiaire. */
export default function EspaceBeneficiaireLayout({
  children,
}: LayoutProps<"/espace-beneficiaire">) {
  return (
    <Espace
      surtitre="Mon espace"
      titre="Espace bénéficiaire"
      menu={menuBeneficiaire}
    >
      {children}
    </Espace>
  );
}
