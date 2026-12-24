import Link from "next/link";
import Pictogramme from "@/components/icones/Pictogramme";
import type { EspaceLien, EspaceMenu } from "@/lib/espaces";

/** Un lien est actif sur sa page et sur ses sous-pages (sauf l'accueil de l'espace). */
function estActif(menu: EspaceMenu, lien: EspaceLien, pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === lien.href) return true;
  return lien.href !== menu.href && pathname.startsWith(`${lien.href}/`);
}

/**
 * Liens du menu latéral d'un espace.
 * Sans `pathname`, aucun lien n'est mis en évidence (affichage pendant le chargement).
 */
export default function MenuEspace({
  menu,
  pathname = null,
}: {
  menu: EspaceMenu;
  pathname?: string | null;
}) {
  return (
    <nav className="sidebar" aria-label={menu.title}>
      <Link href={menu.href} className="sidebar-title">
        {menu.title}
      </Link>
      {menu.links.map((lien) => {
        const actif = estActif(menu, lien, pathname);
        return (
          <Link
            key={lien.href}
            href={lien.href}
            className={actif ? "sidebar-link active" : "sidebar-link"}
            aria-current={actif ? "page" : undefined}
          >
            <Pictogramme nom={lien.icone} className="icon sidebar-icone" />
            {lien.label}
          </Link>
        );
      })}
    </nav>
  );
}
