import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import CleAnimee from "@/components/maintenance/CleAnimee";
import IllustrationOrdinateur from "@/components/maintenance/IllustrationOrdinateur";
import { getPhoneLink } from "@/lib/agency";
import { retourPrevu } from "@/lib/maintenance";
import { fetchAgency } from "@/lib/fetch-agency";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Maintenance en cours",
  robots: { index: false, follow: false },
};

/** Retour prévu : lu à la visite (variable d'environnement), d'où io() dans <Suspense>. */
async function Retour() {
  await io();
  const retour = retourPrevu();
  if (!retour) return null;
  return <p className="maintenance-retour">Retour prévu : {retour}</p>;
}

/**
 * Page de maintenance (voir lib/maintenance.ts) : hors de la mise en page du site,
 * dont tous les liens mèneraient ici. Les coordonnées de l'agence restent accessibles.
 */
export default async function Maintenance() {
  const agency = await fetchAgency();
  return (
    <main className="maintenance">
      <p className="maintenance-marque">
        {agency.name}
        <small>{site.tagline}</small>
      </p>
      <div className="maintenance-grille">
        <div className="maintenance-texte">
          <span className="maintenance-icone">
            <CleAnimee />
          </span>

          <h1>
            Maintenance <span>en cours</span>
          </h1>

          <p className="maintenance-message">
            Le site fait une courte pause.
            <br />
            Nous l&apos;améliorons pour mieux vous accompagner.
            <br />
            Merci de revenir dans quelques instants.
          </p>

          <Suspense>
            <Retour />
          </Suspense>

          <div className="maintenance-progression" role="presentation">
            <span />
          </div>

          <p className="maintenance-merci">Merci pour votre patience.</p>

          <p className="maintenance-contact">
            Besoin de nous joindre ?{" "}
            <a href={getPhoneLink(agency.phoneNumber)}>{agency.phoneNumber}</a>
            {" · "}
            <a href={`mailto:${agency.email}`}>{agency.email}</a>
          </p>
        </div>

        <IllustrationOrdinateur />
      </div>
    </main>
  );
}
