import IconeTri from "@/components/icones/IconeTri";
import type { OrdreTri } from "@/lib/dates";

const libellesPasses: Record<OrdreTri, string> = { recent: "Du plus récent", ancien: "Du plus ancien" };
/** Dates à venir (sessions, échéances) : « ancien » = la plus proche d'abord. */
export const libellesAVenir: Record<OrdreTri, string> = { recent: "Du plus lointain", ancien: "Du plus proche" };

/** Bouton de tri d'une liste datée : un clic inverse l'ordre ; l'icône et le libellé disent l'ordre actuel. */
export default function BoutonTri({ ordre, onChange, libelles = libellesPasses }: { ordre: OrdreTri; onChange: (ordre: OrdreTri) => void; libelles?: Record<OrdreTri, string> }) {
  return (
    <button type="button" className="bouton-tri" title="Inverser l'ordre"
      aria-label={`Ordre : ${libelles[ordre].toLowerCase()}. Inverser l'ordre`}
      onClick={() => onChange(ordre === "recent" ? "ancien" : "recent")}>
      <IconeTri sens={ordre === "recent" ? "decroissant" : "croissant"} />
      <span className="bouton-tri-libelle">{libelles[ordre]}</span>
    </button>
  );
}
