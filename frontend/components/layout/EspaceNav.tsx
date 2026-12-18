"use client";

import { usePathname } from "next/navigation";
import MenuEspace from "@/components/layout/MenuEspace";
import type { EspaceMenu } from "@/lib/espaces";

/**
 * Menu latéral avec la page active mise en évidence.
 * Composant client : il lit l'adresse courante.
 */
export default function EspaceNav({ menu }: { menu: EspaceMenu }) {
  return <MenuEspace menu={menu} pathname={usePathname()} />;
}
