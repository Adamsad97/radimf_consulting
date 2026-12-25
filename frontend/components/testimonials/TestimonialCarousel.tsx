"use client";

import { useEffect, useRef } from "react";
import IconeChevron from "@/components/icones/IconeChevron";
import TestimonialPhoto from "@/components/testimonials/TestimonialPhoto";
import { getDisplayedName, type Testimonial } from "@/lib/testimonials";

/** Vitesse du défilement automatique, en pixels par milliseconde (environ une carte toutes les 8 secondes). */
const SPEED = 0.045;
const isMotionReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function TestimonialCard({ testimonial, isCopy }: { testimonial: Testimonial; isCopy?: boolean }) {
  return (
    <figure className={isCopy ? "card testimonial testimonial-copy" : "card testimonial"} aria-hidden={isCopy} inert={isCopy}>
      <span className="testimonial-quote-mark" aria-hidden="true">“</span>
      <figcaption className="testimonial-author">
        <TestimonialPhoto {...testimonial} />
        <span className="testimonial-name">
          {getDisplayedName(testimonial)}
          {testimonial.context && <span className="testimonial-context">{testimonial.context}</span>}
        </span>
      </figcaption>
      <blockquote className="testimonial-text">« {testimonial.text} »</blockquote>
    </figure>
  );
}

/**
 * Témoignages du site. Défilement continu en boucle
 * (arrêté tant que le pointeur est sur un témoignage ; aucun si le visiteur réduit les animations), flèches pour
 * revenir à un témoignage passé ou avancer, défilement au doigt ou à la molette.
 */
export default function TestimonialCarousel({ testimonials }: { testimonials: Testimonial[] }) {
  const carouselRef = useRef<HTMLDivElement>(null);
  // Pointeur sur un témoignage ; reprise après un déplacement à la main (flèches, doigt, molette).
  const isOnTestimonial = useRef(false);
  const resumeAt = useRef(0);
  const delay = (milliseconds: number) => { resumeAt.current = performance.now() + milliseconds; };
  // Série d'origine + copies : assez de cartes (au moins 11) pour couvrir les écrans les plus larges pendant la boucle.
  const seriesCount = 1 + Math.ceil(10 / testimonials.length);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel || isMotionReduced()) return;
    let position = carousel.scrollLeft;
    let previousTime = performance.now();
    let frame = requestAnimationFrame(function advance(currentTime) {
      // Déplacé à la main (flèches, doigt) : on repart de là.
      if (Math.abs(carousel.scrollLeft - position) > 2) position = carousel.scrollLeft;
      if (!isOnTestimonial.current && currentTime >= resumeAt.current) {
        // Les cartes sont répétées : après une série, on revient au début sans que cela se voie.
        position = (position + (currentTime - previousTime) * SPEED) % (carousel.scrollWidth / seriesCount);
        carousel.scrollLeft = position;
      }
      previousTime = currentTime;
      frame = requestAnimationFrame(advance);
    });
    return () => cancelAnimationFrame(frame);
  }, [seriesCount]);

  /** Témoignage précédent (-1) ou suivant (1), aligné sur le bord d'une carte ; la boucle continue dans les deux sens. */
  function move(direction: -1 | 1) {
    const carousel = carouselRef.current;
    const card = carousel?.querySelector<HTMLElement>(".testimonial");
    if (!carousel || !card) return;
    const step = card.offsetWidth + parseFloat(getComputedStyle(card).marginRight);
    const isReduced = isMotionReduced();
    delay(800);
    if (!isReduced) {
      const seriesWidth = carousel.scrollWidth / seriesCount;
      if (direction < 0 && carousel.scrollLeft < step) carousel.scrollLeft += seriesWidth;
      if (direction > 0 && carousel.scrollLeft + step >= seriesWidth) carousel.scrollLeft -= seriesWidth;
    }
    carousel.scrollTo({ left: (Math.round(carousel.scrollLeft / step) + direction) * step, behavior: isReduced ? "auto" : "smooth" });
  }

  return (
    <section className="section testimonials-section" aria-labelledby="titre-temoignages">
      <div className="wrap">
        <div className="testimonials-head">
          <div>
            <span className="eyebrow">Témoignages</span>
            <h2 id="titre-temoignages">Ils nous ont fait confiance.</h2>
          </div>
          <div className="testimonials-arrows">
            <button type="button" className="testimonial-arrow" aria-label="Témoignage précédent" onClick={() => move(-1)}>
              <IconeChevron sens="gauche" />
            </button>
            <button type="button" className="testimonial-arrow" aria-label="Témoignage suivant" onClick={() => move(1)}>
              <IconeChevron sens="droite" />
            </button>
          </div>
        </div>
      </div>
      <div ref={carouselRef} className="testimonial-carousel"
        onPointerOver={(event) => { isOnTestimonial.current = event.pointerType !== "touch" && (event.target as Element).closest(".testimonial") !== null; }}
        onPointerLeave={() => { isOnTestimonial.current = false; }}
        onPointerDown={() => delay(3000)} onWheel={() => delay(1500)}>
        <div className="testimonial-carousel-track">
          {testimonials.map((testimonial) => <TestimonialCard key={testimonial.id} testimonial={testimonial} />)}
          {Array.from({ length: seriesCount - 1 }, (_, copyIndex) => testimonials.map((testimonial) => <TestimonialCard key={`${copyIndex}-${testimonial.id}`} testimonial={testimonial} isCopy />))}
        </div>
      </div>
    </section>
  );
}
