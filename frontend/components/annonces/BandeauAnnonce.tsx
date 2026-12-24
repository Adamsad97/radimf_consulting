import Link from "next/link";
import IconeCroix from "@/components/icones/IconeCroix";
import Pictogramme from "@/components/icones/Pictogramme";
import type { Annonce } from "@/lib/annonces";
import IconeChevron from "@/components/icones/IconeChevron";

/** Une annonce en bandeau : icône selon le niveau, texte, lien facultatif, bouton pour la fermer. */
export default function BandeauAnnonce({ annonce, onFermer }: { annonce: Omit<Annonce, "id">; onFermer?: () => void }) {
  return (
    <div className={`annonce annonce-${annonce.niveau}`} role={annonce.niveau === "important" ? "alert" : "status"}>
      <div className="annonce-contenu">
        <Pictogramme nom={annonce.niveau === "important" ? "alerte" : "message"} className="annonce-icone" />
        <p className="annonce-texte">
          {annonce.texte}
          {annonce.lien && <> <Link href={annonce.lien.href} className="annonce-lien">{annonce.lien.libelle}<IconeChevron sens="droite" className="icon icon-apres" /></Link></>}
        </p>
        {onFermer && (
          <button type="button" className="annonce-fermer" onClick={onFermer} aria-label="Fermer l'annonce" title="Fermer l'annonce">
            <IconeCroix />
          </button>
        )}
      </div>
    </div>
  );
}
