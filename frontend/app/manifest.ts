import type { MetadataRoute } from "next";
import { fetchAgency } from "@/lib/fetch-agency";

/** Ajout du site à l'écran d'accueil d'un téléphone, comme une application. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const agency = await fetchAgency();
  return {
    name: "RADIMF — Services & Consulting",
    short_name: agency.name,
    description: agency.slogan,
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#244b3c",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
