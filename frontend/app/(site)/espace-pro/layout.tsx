import type { Metadata } from "next";
import Espace from "@/components/layout/Espace";
import { menuPro } from "@/lib/espaces";

/** Espace privé : jamais dans les moteurs de recherche. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Mise en page de l'espace professionnel. */
export default function EspaceProLayout({ children }: LayoutProps<"/espace-pro">) {
  return (
    <Espace
      surtitre="Espace agent"
      titre="Espace professionnel"
      watchesInactivity
      menu={menuPro}
    >
      {children}
    </Espace>
  );
}
