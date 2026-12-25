/** Photo d'un témoignage : JPG, PNG ou WebP, 5 Mo maximum. */
export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAXIMUM_PHOTO_SIZE_IN_BYTES = 5 * 1024 * 1024;
/** Petit côté de la photo publiée : assez pour le cercle affiché, même sur un écran très précis. */
const PUBLISHED_PHOTO_SIDE = 400;

export function getPhotoError({ type, size }: File): string | null {
  if (!ACCEPTED_PHOTO_TYPES.includes(type)) return "La photo doit être au format JPG, PNG ou WebP.";
  return size > MAXIMUM_PHOTO_SIZE_IN_BYTES ? "La photo dépasse 5 Mo." : null;
}

/** Redessine la photo dans le navigateur : plus légère, et sans les informations cachées du fichier (lieu et date de la prise de vue). Nul si elle est illisible. */
export async function redrawPhoto(file: File): Promise<File | null> {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, PUBLISHED_PHOTO_SIDE / Math.min(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return null;
    // Le JPG n'a pas de transparence : fond blanc plutôt que noir.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const content = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    return content && new File([content], "photo.jpg", { type: content.type });
  } catch {
    return null;
  }
}
