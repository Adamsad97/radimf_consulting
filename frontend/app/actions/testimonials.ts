"use server";

import { toActionResult, type ActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";
import {
  TESTIMONIALS_PER_PAGE, type StaffTestimonial, type StaffTestimonialPage, type TestimonialDetails, type TestimonialFilters, type TestimonialTab,
} from "@/lib/testimonials";

/** Témoignages (administrateur) : rien n'est publié sans sa décision ; l'API inscrit chaque action au journal. */
const errorTexts = { 404: "Ce témoignage n'existe plus." };
const photoErrorTexts = { ...errorTexts, 413: "La photo dépasse 5 Mo.", 415: "La photo doit être au format JPG, PNG ou WebP." };
const visibilityOfTab: Record<TestimonialTab, string | null> = { all: null, visible: "true", hidden: "false" };

const getTestimonialPath = (testimonialId: string, action = "") => `/testimonials/${encodeURIComponent(testimonialId)}${action && `/${action}`}`;

type ApiTestimonialPage = Omit<StaffTestimonialPage, "testimonials"> & { testimonials: (Omit<StaffTestimonial, "photoUrl"> & { hasPhoto: boolean })[] };

export async function fetchTestimonials({ tab, order, page }: TestimonialFilters): Promise<ActionResult<StaffTestimonialPage>> {
  const isVisible = visibilityOfTab[tab];
  const parameters = new URLSearchParams({ order, page: String(page), pageSize: String(TESTIMONIALS_PER_PAGE), ...(isVisible && { isVisible }) });
  const result = toActionResult(await callApi<ApiTestimonialPage>("GET", `/testimonials?${parameters}`));
  if (result.error !== null) return result;
  // `version` : le navigateur affiche la nouvelle photo après un remplacement.
  const version = Date.now();
  const testimonials = result.data.testimonials.map(({ hasPhoto, ...testimonial }) => ({
    ...testimonial, photoUrl: hasPhoto ? `/espace-admin/temoignages/${testimonial.id}/photo?version=${version}` : null,
  }));
  return { error: null, data: { ...result.data, testimonials } };
}

/** L'accord de la personne est coché dans le formulaire. */
export const addTestimonial = async (details: TestimonialDetails) =>
  toActionResult(await callApi<{ id: string }>("POST", "/testimonials", { ...details, isConsentGiven: true }));
export const correctTestimonial = async (testimonialId: string, details: TestimonialDetails) =>
  toActionResult(await callApi("PUT", getTestimonialPath(testimonialId), details), errorTexts).error;
export const changeTestimonialVisibility = async (testimonialId: string, isVisible: boolean) =>
  toActionResult(await callApi("PUT", getTestimonialPath(testimonialId, "visibility"), { isVisible }), errorTexts).error;
export const removeTestimonial = async (testimonialId: string) =>
  toActionResult(await callApi("DELETE", getTestimonialPath(testimonialId)), errorTexts).error;

/** `form` : `isConsentGiven` et `file`. */
export const setTestimonialPhoto = async (testimonialId: string, form: FormData) =>
  toActionResult(await callApi("PUT", getTestimonialPath(testimonialId, "photo"), form), photoErrorTexts).error;
export const removeTestimonialPhoto = async (testimonialId: string) =>
  toActionResult(await callApi("DELETE", getTestimonialPath(testimonialId, "photo")), errorTexts).error;
