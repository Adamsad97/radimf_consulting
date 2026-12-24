import type { Metadata } from "next";
import Espace from "@/components/layout/Espace";
import { menuAdmin } from "@/lib/espaces";

/** Espace privé : jamais dans les moteurs de recherche. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Mise en page de l'espace administrateur (séparé de l'espace agent). */
export default function EspaceAdminLayout({ children }: LayoutProps<"/espace-admin">) {
  return (
    <Espace
      surtitre="Administration"
      titre="Espace administrateur"
      watchesInactivity
      menu={menuAdmin}
    >
      {children}
    </Espace>
  );
}
