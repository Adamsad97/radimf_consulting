import { Suspense, type ReactNode } from "react";
import BoutonDeconnexion from "@/components/layout/BoutonDeconnexion";
import EspaceNav from "@/components/layout/EspaceNav";
import MenuEspace from "@/components/layout/MenuEspace";
import VeilleInactivite from "@/components/layout/VeilleInactivite";
import Bandeau from "@/components/ui/Bandeau";
import type { EspaceMenu } from "@/lib/espaces";

type Props = {
  surtitre: string;
  titre: string;
  introduction?: string;
  menu: EspaceMenu;
  /** Espaces du personnel : déconnexion après inactivité. */
  veilleInactivite?: boolean;
  children: ReactNode;
};

/** Structure commune des espaces : bandeau, menu latéral et contenu. */
export default function Espace({ surtitre, titre, introduction, menu, veilleInactivite, children }: Props) {
  return (
    <>
      <Bandeau surtitre={surtitre} titre={titre}>
        {introduction}
      </Bandeau>

      <div className="section">
        <div className="wrap">
          <div className="dashboard">
            {/* Sur une adresse variable (ex. un dossier), l'adresse n'est connue
                qu'à la visite : Suspense est requis par Next.js 16 (Cache Components). */}
            <div className="espace-colonne">
              <Suspense fallback={<MenuEspace menu={menu} />}>
                <EspaceNav menu={menu} />
              </Suspense>
              <BoutonDeconnexion />
            </div>
            <div className="card">{children}</div>
          </div>
        </div>
      </div>
      {veilleInactivite && <VeilleInactivite />}
    </>
  );
}
