"use client";

import { useEffect, useRef } from "react";
import IconeChevron from "@/components/icones/IconeChevron";
import PhotoTemoin from "@/components/temoignages/PhotoTemoin";
import { signatureAffichee, type Temoignage } from "@/lib/temoignages";
import { useTemoignages } from "@/lib/temoignages-memoire";

/** Vitesse du défilement automatique, en pixels par milliseconde (environ une carte toutes les 8 secondes). */
const VITESSE = 0.045;
const animationsReduites = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Carte({ temoignage, copie }: { temoignage: Temoignage; copie?: boolean }) {
  return (
    <figure className={copie ? "card temoignage defilement-copie" : "card temoignage"} aria-hidden={copie} inert={copie}>
      <span className="temoignage-guillemet" aria-hidden="true">“</span>
      <figcaption className="temoignage-auteur">
        <PhotoTemoin temoignage={temoignage} />
        <span className="temoignage-nom">
          {signatureAffichee(temoignage)}
          {temoignage.contexte && <span className="temoignage-contexte">{temoignage.contexte}</span>}
        </span>
      </figcaption>
      <blockquote className="temoignage-texte">« {temoignage.texte} »</blockquote>
    </figure>
  );
}

/**
 * Témoignages rendus visibles par l'administrateur, du plus récent au plus ancien. Défilement continu en boucle
 * (arrêté tant que le pointeur est sur un témoignage ; aucun si le visiteur réduit les animations), flèches pour
 * revenir à un témoignage passé ou avancer, défilement au doigt ou à la molette. Rien si aucun témoignage.
 */
export default function Temoignages() {
  const defilementRef = useRef<HTMLDivElement>(null);
  // Pointeur sur un témoignage ; reprise après un déplacement à la main (flèches, doigt, molette).
  const surUnTemoignage = useRef(false);
  const repriseA = useRef(0);
  const differer = (millisecondes: number) => { repriseA.current = performance.now() + millisecondes; };
  const visibles = useTemoignages().filter((temoignage) => temoignage.visible).toSorted((premier, second) => second.quand.localeCompare(premier.quand));
  const nombre = visibles.length;
  // Série d'origine + copies : assez de cartes (au moins 11) pour couvrir les écrans les plus larges pendant la boucle.
  const series = 1 + Math.ceil(10 / Math.max(nombre, 1));

  useEffect(() => {
    const defilement = defilementRef.current;
    if (!defilement || animationsReduites()) return;
    let position = defilement.scrollLeft;
    let precedent = performance.now();
    let image = requestAnimationFrame(function avancer(maintenant) {
      // Déplacé à la main (flèches, doigt) : on repart de là.
      if (Math.abs(defilement.scrollLeft - position) > 2) position = defilement.scrollLeft;
      if (!surUnTemoignage.current && maintenant >= repriseA.current) {
        // Les cartes sont répétées : après une série, on revient au début sans que cela se voie.
        position = (position + (maintenant - precedent) * VITESSE) % (defilement.scrollWidth / series);
        defilement.scrollLeft = position;
      }
      precedent = maintenant;
      image = requestAnimationFrame(avancer);
    });
    return () => cancelAnimationFrame(image);
  }, [nombre, series]);

  /** Témoignage précédent (-1) ou suivant (1), aligné sur le bord d'une carte ; la boucle continue dans les deux sens. */
  function aller(sens: -1 | 1) {
    const defilement = defilementRef.current;
    const carte = defilement?.querySelector<HTMLElement>(".temoignage");
    if (!defilement || !carte) return;
    const pas = carte.offsetWidth + parseFloat(getComputedStyle(carte).marginRight);
    const reduites = animationsReduites();
    differer(800);
    if (!reduites) {
      const serie = defilement.scrollWidth / series;
      if (sens < 0 && defilement.scrollLeft < pas) defilement.scrollLeft += serie;
      if (sens > 0 && defilement.scrollLeft + pas >= serie) defilement.scrollLeft -= serie;
    }
    defilement.scrollTo({ left: (Math.round(defilement.scrollLeft / pas) + sens) * pas, behavior: reduites ? "auto" : "smooth" });
  }

  if (nombre === 0) return null;
  return (
    <section className="section section-temoignages" aria-labelledby="titre-temoignages">
      <div className="wrap">
        <div className="temoignages-entete">
          <div>
            <span className="eyebrow">Témoignages</span>
            <h2 id="titre-temoignages">Ils nous ont fait confiance.</h2>
          </div>
          <div className="temoignages-fleches">
            <button type="button" className="fleche-temoignage" aria-label="Témoignage précédent" onClick={() => aller(-1)}>
              <IconeChevron sens="gauche" />
            </button>
            <button type="button" className="fleche-temoignage" aria-label="Témoignage suivant" onClick={() => aller(1)}>
              <IconeChevron sens="droite" />
            </button>
          </div>
        </div>
      </div>
      <div ref={defilementRef} className="defilement"
        onPointerOver={(evenement) => { surUnTemoignage.current = evenement.pointerType !== "touch" && (evenement.target as Element).closest(".temoignage") !== null; }}
        onPointerLeave={() => { surUnTemoignage.current = false; }}
        onPointerDown={() => differer(3000)} onWheel={() => differer(1500)}>
        <div className="defilement-piste">
          {visibles.map((temoignage) => <Carte key={temoignage.id} temoignage={temoignage} />)}
          {Array.from({ length: series - 1 }, (_, copie) => visibles.map((temoignage) => <Carte key={`copie-${copie}-${temoignage.id}`} temoignage={temoignage} copie />))}
        </div>
      </div>
    </section>
  );
}
