import type { DateOrder } from "@/components/ui/DateSortButton";

/** Témoignage affiché sur le site. `signature` : nom choisi par la personne ; `context` : ce sur quoi porte le témoignage. */
export type Testimonial = { id: string; text: string; signature: string; context: string; receivedOn: string; photoUrl: string | null };

export const testimonialSources = { survey: "Proposé dans l'enquête de satisfaction", agency: "Reçu à l'agence" };
/** Vu par l'administrateur, qui peut corriger l'orthographe : `originalText` reste le texte écrit par la personne. */
export type StaffTestimonial = Testimonial & { originalText: string; source: keyof typeof testimonialSources; isVisible: boolean };
export type StaffTestimonialPage = { testimonials: StaffTestimonial[]; visibleCount: number; hiddenCount: number };
export type TestimonialDetails = Pick<Testimonial, "text" | "signature" | "context">;

export const testimonialTabs = { all: "Tous", visible: "Visibles sur le site", hidden: "Non visibles" };
export type TestimonialTab = keyof typeof testimonialTabs;
export type TestimonialFilters = { tab: TestimonialTab; search: string; order: DateOrder; page: number };
export const TESTIMONIALS_PER_PAGE = 5;

export const getDisplayedName = ({ signature }: Pick<Testimonial, "signature">) => signature || "Un bénéficiaire";
