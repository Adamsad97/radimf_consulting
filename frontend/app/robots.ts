import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** Robots des moteurs de recherche : ni les espaces privés, ni les liens personnels (envoi, avis), ni les pages de compte. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/espace-beneficiaire", "/espace-pro", "/espace-admin", "/depot", "/avis", "/connexion-pro", "/activer-compte", "/mot-de-passe-oublie", "/nouveau-mot-de-passe", "/maintenance"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
