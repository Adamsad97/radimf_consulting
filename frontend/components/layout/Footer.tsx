import Link from "next/link";
import { libellesReseaux, mentionsLegales } from "@/lib/mentions-legales";
import { site } from "@/lib/site";

export default function Footer() {
  // Un réseau social n'apparaît que si son lien est renseigné.
  const reseaux = (Object.keys(mentionsLegales.reseaux) as (keyof typeof mentionsLegales.reseaux)[]).filter(
    (reseau) => mentionsLegales.reseaux[reseau],
  );
  return (
    <footer className="site-footer">
      <div className="foot">
        <div>
          <strong>{site.name}</strong>
          <p>Services & Consulting · {site.slogan}</p>
        </div>
        <div className="foot-contact">
          <div>
            <strong>
              <Link href="/contact" className="foot-titre-lien">
                Nous contacter
              </Link>
            </strong>
            <p>
              {site.adresse ? `${site.adresse} · ` : ""}
              {site.location} · <a href={`mailto:${site.email}`}>{site.email}</a> ·{" "}
              <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>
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
