import { openApiDocument } from "@/lib/api-client";

/** Photo d'un témoignage affiché sur l'accueil : l'API la refuse dès que le témoignage est masqué. */
export async function GET(_request: Request, { params }: RouteContext<"/temoignages/[testimonialId]/photo">) {
  return openApiDocument(`/public-testimonials/${encodeURIComponent((await params).testimonialId)}/photo`);
}
