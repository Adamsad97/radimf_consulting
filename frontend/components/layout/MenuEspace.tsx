import Link from "next/link";
import IconeChevron from "@/components/icones/IconeChevron";
import Pictogramme from "@/components/icones/Pictogramme";
import type { EspaceLien, EspaceMenu } from "@/lib/espaces";

type Props = {
  menu: EspaceMenu;
  pathname?: string | null;
  /** Téléphone et tablette : liens dépliés. Sur ordinateur, ils sont toujours visibles. */
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
};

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
export default function MenuEspace({ menu, pathname = null, isOpen = false, onOpenChange }: Props) {
  const close = onOpenChange && (() => onOpenChange(false));
  return (
    <nav className="sidebar" aria-label={menu.title}>
      <div className="sidebar-head">
        <Link href={menu.href} className="sidebar-title" onClick={close}>
          {menu.title}
        </Link>
        <button type="button" className="sidebar-toggle" aria-expanded={isOpen} onClick={onOpenChange && (() => onOpenChange(!isOpen))}>
          Menu
          <IconeChevron sens={isOpen ? "haut" : "bas"} className="icon" />
        </button>
      </div>
      <div className={isOpen ? "sidebar-links sidebar-links-open" : "sidebar-links"}>
        {menu.links.map((lien) => {
          const actif = estActif(menu, lien, pathname);
          return (
            <Link
              key={lien.href}
              href={lien.href}
              className={actif ? "sidebar-link active" : "sidebar-link"}
              aria-current={actif ? "page" : undefined}
              onClick={close}
            >
              <Pictogramme nom={lien.icone} className="icon sidebar-icone" />
              {lien.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
