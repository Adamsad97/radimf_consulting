import Image from "next/image";
import Pictogramme from "@/components/icones/Pictogramme";
import { getDisplayedName, type Testimonial } from "@/lib/testimonials";

/** Photo de la personne si elle a été ajoutée, sinon l'initiale du nom affiché, ou une silhouette pour un témoignage sans nom. */
export default function TestimonialPhoto({ photoUrl, signature }: Pick<Testimonial, "photoUrl" | "signature">) {
  if (photoUrl) return <Image src={photoUrl} alt={`Photo de ${getDisplayedName({ signature })}`} width={56} height={56} unoptimized className="testimonial-photo" />;
  return (
    <span className="testimonial-photo testimonial-photo-initial" aria-hidden="true">
      {signature ? signature.charAt(0) : <Pictogramme nom="personne" className="testimonial-photo-icon" />}
    </span>
  );
}
