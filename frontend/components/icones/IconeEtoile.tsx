import Pictogramme from "@/components/icones/Pictogramme";

/** Étoile d'une note : pleine (colorée) ou vide (contour seul). */
export default function IconeEtoile({ pleine }: { pleine: boolean }) {
  return <Pictogramme nom="etoile" className={pleine ? "etoile-trace etoile-trace-pleine" : "etoile-trace"} />;
}
