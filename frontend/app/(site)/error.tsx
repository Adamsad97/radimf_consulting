"use client";

import Link from "next/link";
import { useAgency } from "@/components/layout/AgencyProvider";
import Bandeau from "@/components/ui/Bandeau";

/** Une page a planté : message clair, nouvel essai, ou retour à l'accueil (en-tête et pied de page restent). */
export default function Erreur({ retry }: { error: unknown; retry: () => void }) {
  const { phoneNumber } = useAgency();
  return (
    <>
      <Bandeau surtitre="Erreur" titre="La page n'a pas pu s'afficher">
        Réessayez dans un instant. Si le problème continue, appelez RADIMF au {phoneNumber}.
      </Bandeau>
      <div className="section">
        <div className="wrap">
          <button type="button" className="btn" onClick={retry}>Réessayer</button>
          <Link href="/" className="btn btn-outline">Retour à l&apos;accueil</Link>
        </div>
      </div>
    </>
  );
}
