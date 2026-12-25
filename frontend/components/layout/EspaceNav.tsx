"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import MenuEspace from "@/components/layout/MenuEspace";
import type { EspaceMenu } from "@/lib/espaces";

/**
 * Menu latéral avec la page active mise en évidence ; replié sur téléphone et tablette, il se referme après un choix.
 * Composant client : il lit l'adresse courante.
 */
export default function EspaceNav({ menu }: { menu: EspaceMenu }) {
  const [isOpen, setIsOpen] = useState(false);
  return <MenuEspace menu={menu} pathname={usePathname()} isOpen={isOpen} onOpenChange={setIsOpen} />;
}
