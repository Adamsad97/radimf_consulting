import Pictogramme from "@/components/icones/Pictogramme";

/** Étoile d'une note : pleine (colorée) ou vide (contour seul). */
export default function StarIcon({ isFilled }: { isFilled: boolean }) {
  return <Pictogramme nom="etoile" className={isFilled ? "star-icon star-icon-filled" : "star-icon"} />;
}
