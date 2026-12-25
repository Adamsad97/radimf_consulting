import { openApiDocument } from "@/lib/api-client";

/** Photo d'un témoignage, même non publié : l'API vérifie que la personne connectée est administrateur. */
export async function GET(_request: Request, { params }: RouteContext<"/espace-admin/temoignages/[testimonialId]/photo">) {
  return openApiDocument(`/testimonials/${encodeURIComponent((await params).testimonialId)}/photo`);
}
