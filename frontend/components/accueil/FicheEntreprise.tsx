import { site } from "@/lib/site";

/**
 * Fiche « entreprise locale » lisible par Google (données structurées schema.org) :
 * nom, activité, zone, téléphone, e-mail. TODO : ajouter l'adresse et les horaires une fois connus.
 */
const fiche = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "RADIMF — Services & Consulting",
  slogan: site.slogan,
  description:
    "Information, orientation, accompagnement administratif et social, médiation interculturelle et consulting, depuis Poitiers et partout en France.",
  url: site.url,
  telephone: `+33 ${site.phone.slice(1)}`,
  email: site.email,
  // Accompagnement partout en France ; l'agence est à Poitiers.
  areaServed: { "@type": "Country", name: "France" },
  knowsLanguage: "fr",
};

export default function FicheEntreprise() {
  // Guide Next.js « JSON-LD » : le texte est échappé (« < ») avant d'être inséré dans la page.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(fiche).replace(/</g, "\u003c") }} />;
}
