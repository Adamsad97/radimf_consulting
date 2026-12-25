import TestimonialCarousel from "@/components/testimonials/TestimonialCarousel";
import { callApi } from "@/lib/api-client";
import type { Testimonial } from "@/lib/testimonials";

/** Témoignages rendus visibles par l'administrateur, du plus récent au plus ancien ; rien s'il n'y en a pas. À placer dans <Suspense>. */
export default async function PublicTestimonials() {
  const result = await callApi<(Omit<Testimonial, "photoUrl"> & { hasPhoto: boolean })[]>("GET", "/public-testimonials");
  if (!result.isSuccess || result.data.length === 0) return null;
  return (
    <TestimonialCarousel testimonials={result.data.map(({ hasPhoto, ...testimonial }) => ({
      ...testimonial, photoUrl: hasPhoto ? `/temoignages/${testimonial.id}/photo` : null,
    }))} />
  );
}
