"use client";

import { useId } from "react";
import Pictogramme from "@/components/icones/Pictogramme";
import TestimonialPhoto from "@/components/testimonials/TestimonialPhoto";
import { ACCEPTED_PHOTO_TYPES, getPhotoError, redrawPhoto } from "@/lib/testimonial-photo";

type Props = {
  photoUrl: string | null;
  signature: string;
  /** Photo vérifiée et redessinée, prête à être envoyée. */
  onChoose: (photo: File) => void;
  onRemove: () => void;
  onError: (error: string) => void;
};

/** Photo facultative d'un témoignage : le cercle ouvre le choix du fichier (champ masqué mais accessible au clavier). */
export default function PhotoField({ photoUrl, signature, onChoose, onRemove, onError }: Props) {
  const inputId = useId();
  const circleLabel = photoUrl ? "Changer la photo" : "Choisir une photo";

  async function choose(file: File) {
    const error = getPhotoError(file);
    if (error) return onError(error);
    const photo = await redrawPhoto(file);
    if (photo) onChoose(photo);
    else onError("Cette photo ne peut pas être lue : choisissez-en une autre.");
  }

  return (
    <div className="field">
      <label htmlFor={inputId}>Photo (facultatif)</label>
      <div className="photo-choice">
        <label htmlFor={inputId} className="photo-circle" title={circleLabel}>
          <TestimonialPhoto photoUrl={photoUrl} signature={signature} />
          <span className="photo-circle-badge" aria-hidden="true"><Pictogramme nom="appareil-photo" /></span>
          <span className="texte-masque">{circleLabel}</span>
        </label>
        <input id={inputId} type="file" accept={ACCEPTED_PHOTO_TYPES.join(",")} className="texte-masque" onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void choose(file);
        }} />
        {photoUrl && <button type="button" className="file-action file-action-danger" onClick={onRemove}>Retirer la photo</button>}
      </div>
      <p className="hint">Cliquez sur le cercle pour choisir une photo : JPG, PNG ou WebP, 5 Mo maximum. Sans photo : l&apos;initiale du nom, ou une silhouette sans nom.</p>
    </div>
  );
}
