import Image from "next/image";
import IconeTableau from "@/components/icones/IconeTableau";
import { signatureAffichee, type Temoignage } from "@/lib/temoignages";

/** Photo du témoin si elle a été ajoutée, sinon l'initiale du nom affiché, ou une silhouette pour un témoignage sans nom. */
export default function PhotoTemoin({ temoignage }: { temoignage: Pick<Temoignage, "photo" | "signature"> }) {
  const nom = signatureAffichee(temoignage);
  if (temoignage.photo) return <Image src={temoignage.photo} alt={`Photo de ${nom}`} width={56} height={56} unoptimized className="photo-temoin" />;
  return (
    <span className="photo-temoin photo-temoin-initiale" aria-hidden="true">
      {temoignage.signature ? temoignage.signature.charAt(0) : <IconeTableau nom="personne" className="photo-temoin-icone" />}
    </span>
  );
}
