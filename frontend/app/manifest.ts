import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** Ajout du site à l'écran d'accueil d'un téléphone, comme une application. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RADIMF — Services & Consulting",
    short_name: site.name,
    description: site.slogan,
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#244b3c",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
