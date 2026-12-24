import { ImageResponse } from "next/og";
import EmblemeRadimf from "@/components/layout/EmblemeRadimf";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Icône pour l'écran d'accueil des iPhone : l'emblème sur fond carré (le système l'arrondit). */
export default function Icone() {
  return new ImageResponse(<EmblemeRadimf taille={size.width} rayon={0} />, size);
}
