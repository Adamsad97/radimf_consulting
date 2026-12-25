import Link from "next/link";
import { getPhoneLink } from "@/lib/agency";
import { libellesReseaux, mentionsLegales } from "@/lib/mentions-legales";
import { fetchAgency } from "@/lib/fetch-agency";

export default async function Footer() {
  const agency = await fetchAgency();
  // Un réseau social n'apparaît que si son lien est renseigné.
  const reseaux = (Object.keys(mentionsLegales.reseaux) as (keyof typeof mentionsLegales.reseaux)[]).filter(
    (reseau) => mentionsLegales.reseaux[reseau],
  );
  return (
    <footer className="site-footer">
      <div className="foot">
        <div>
          <strong>{agency.name}</strong>
          <p>Services & Consulting · {agency.slogan}</p>
        </div>
        <div className="foot-contact">
          <div>
            <strong>
              <Link href="/contact" className="foot-titre-lien">
                Nous contacter
              </Link>
            </strong>
            <p>
              {agency.postalAddress ? `${agency.postalAddress} · ` : ""}
              {agency.serviceArea} · <a href={`mailto:${agency.email}`}>{agency.email}</a> ·{" "}
              <a href={getPhoneLink(agency.phoneNumber)}>{agency.phoneNumber}</a>
            </p>
          </div>
          <Link href="/rendez-vous" className="btn">
            Prendre rendez-vous
          </Link>
        </div>
      </div>
      <nav className="foot-liens" aria-label="Informations légales">
        <Link href="/mentions-legales">Mentions légales</Link>
        <Link href="/confidentialite">Confidentialité</Link>
        {reseaux.map((reseau) => (
          <a key={reseau} href={mentionsLegales.reseaux[reseau]} target="_blank" rel="noopener">
            {libellesReseaux[reseau]}
          </a>
        ))}
      </nav>
    </footer>
  );
}
