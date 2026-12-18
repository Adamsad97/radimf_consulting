"use client";

import { usePathname } from "next/navigation";
import MenuPrincipal from "@/components/layout/MenuPrincipal";

/**
 * Menu principal avec la page active mise en évidence.
 * Composant client : il lit l'adresse courante.
 */
export default function NavLinks() {
  return <MenuPrincipal pathname={usePathname()} />;
}
