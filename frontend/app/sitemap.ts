import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** Pages publiques à faire connaître aux moteurs de recherche, des plus importantes aux moins importantes. */
const pages: [chemin: string, priorite: number][] = [
  ["", 1], ["/services", 0.9], ["/rendez-vous", 0.9], ["/qui-sommes-nous", 0.8], ["/nos-publics", 0.8],
  ["/ateliers", 0.7], ["/tarifs", 0.7], ["/contact", 0.8], ["/connexion", 0.4], ["/mentions-legales", 0.2], ["/confidentialite", 0.2],
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(([chemin, priorite]) => ({ url: `${site.url}${chemin}`, changeFrequency: "monthly", priority: priorite }));
}
