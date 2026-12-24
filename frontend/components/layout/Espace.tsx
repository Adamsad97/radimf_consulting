import { Suspense, type ReactNode } from "react";
import EspaceNav from "@/components/layout/EspaceNav";
import InactivityWatcher from "@/components/layout/InactivityWatcher";
import MenuEspace from "@/components/layout/MenuEspace";
import SignOutButton from "@/components/layout/SignOutButton";
import Bandeau from "@/components/ui/Bandeau";
import type { EspaceMenu } from "@/lib/espaces";

type Props = {
  surtitre: string;
  titre: string;
  introduction?: string;
  menu: EspaceMenu;
  /** Espaces du personnel : déconnexion après inactivité. */
  watchesInactivity?: boolean;
  children: ReactNode;
};

/** Structure commune des espaces : bandeau, menu latéral et contenu. */
export default function Espace({ surtitre, titre, introduction, menu, watchesInactivity, children }: Props) {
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
              <SignOutButton />
            </div>
            <div className="card">{children}</div>
          </div>
        </div>
      </div>
      {watchesInactivity && <InactivityWatcher />}
    </>
  );
}
