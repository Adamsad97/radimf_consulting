import { ImageResponse } from "next/og";
import EmblemeRadimf from "@/components/layout/EmblemeRadimf";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** Icône du site et de l'application : l'emblème RADIMF. */
export default function Icone() {
  return new ImageResponse(<EmblemeRadimf taille={size.width} />, size);
}
