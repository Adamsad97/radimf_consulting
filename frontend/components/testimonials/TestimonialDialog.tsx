"use client";

import { useId, useState, type FormEvent } from "react";
import { addTestimonial, correctTestimonial, removeTestimonialPhoto, setTestimonialPhoto } from "@/app/actions/testimonials";
import PhotoField from "@/components/testimonials/PhotoField";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { useConfirmation } from "@/components/ui/useConfirmation";
import type { StaffTestimonial } from "@/lib/testimonials";

type Props = {
  /** Nul : fermée ; « new » : témoignage reçu à l'agence ; sinon : témoignage à corriger. */
  testimonial: StaffTestimonial | "new" | null;
  onClose: () => void;
  onSaved: () => void;
};

/** Correction d'un témoignage (orthographe, nom affiché, photo facultative) ou ajout d'un témoignage reçu à l'agence. */
export default function TestimonialDialog({ testimonial, onClose, onSaved }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={testimonial !== null} onFermer={onClose} titreId={titleId}>
      {testimonial && <TestimonialForm testimonial={testimonial === "new" ? null : testimonial} titleId={titleId} onClose={onClose} onSaved={onSaved} />}
    </Fenetre>
  );
}

function TestimonialForm({ testimonial, titleId, onClose, onSaved }: Omit<Props, "testimonial"> & { testimonial: StaffTestimonial | null; titleId: string }) {
  const fieldId = useId();
  const [text, setText] = useState(testimonial?.text ?? "");
  const [signature, setSignature] = useState(testimonial?.signature ?? "");
  const [context, setContext] = useState(testimonial?.context ?? "");
  const [isConsentGiven, setIsConsentGiven] = useState(false);
  /** Déjà enregistré ; après un ajout dont la photo a été refusée, un nouvel essai ne crée pas un second témoignage. */
  const [savedId, setSavedId] = useState(testimonial?.id ?? null);
  const [newPhoto, setNewPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState(testimonial?.photoUrl ?? null);
  const [isPhotoConsentGiven, setIsPhotoConsentGiven] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const confirmation = useConfirmation();

  function changePhoto(photo: File | null) {
    setNewPhoto(photo);
    setPhotoUrl(photo && URL.createObjectURL(photo));
    setIsPhotoConsentGiven(false);
    setError(null);
  }

  async function savePhoto(testimonialId: string): Promise<string | null> {
    if (newPhoto) {
      const form = new FormData();
      form.set("isConsentGiven", String(isPhotoConsentGiven));
      form.set("file", newPhoto);
      return setTestimonialPhoto(testimonialId, form);
    }
    return testimonial?.photoUrl && !photoUrl ? removeTestimonialPhoto(testimonialId) : null;
  }

  async function saveTestimonial(): Promise<string | null> {
    const details = { text: text.trim(), signature: signature.trim(), context: context.trim() };
    if (savedId) return (await correctTestimonial(savedId, details)) ?? savePhoto(savedId);
    const result = await addTestimonial(details);
    if (result.error !== null) return result.error;
    setSavedId(result.data.id);
    return savePhoto(result.data.id);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) return setError("Écrivez le témoignage.");
    if (!testimonial && !isConsentGiven) return setError("Le témoignage ne peut être ajouté qu'avec l'accord de la personne.");
    if (newPhoto && !isPhotoConsentGiven) return setError("La photo ne peut être publiée qu'avec l'accord de la personne.");
    setIsSaving(true);
    const saveError = await saveTestimonial();
    setIsSaving(false);
    if (saveError === null) onSaved();
    else setError(saveError);
  }

  return (
    <>
      <form onSubmit={save} noValidate>
        <h2 id={titleId}>{testimonial ? "Corriger le témoignage" : "Ajouter un témoignage reçu à l'agence"}</h2>
        {testimonial && <p className="hint">Corrigez l&apos;orthographe sans changer le sens : le texte d&apos;origine reste consultable.</p>}
        <Champ id={`${fieldId}-text`} label="Témoignage" requis>
          <textarea id={`${fieldId}-text`} rows={4} maxLength={500} value={text} onChange={(event) => { setText(event.target.value); setError(null); }} />
        </Champ>
        {testimonial && testimonial.originalText !== text && (
          <div className="annonce-apercu testimonial-original">
            <p className="recherche-label">Texte d&apos;origine</p>
            <p className="envoi-corps">{testimonial.originalText}</p>
            <button type="button" className="file-action" onClick={() => confirmation.demander({
              titre: "Rétablir le texte d'origine ?", libelleConfirmer: "Rétablir", danger: false,
              texte: "Les corrections du témoignage seront remplacées par le texte écrit par la personne (enregistrez ensuite).",
              caseAConfirmer: "Je confirme le retour au texte d'origine", action: () => setText(testimonial.originalText),
            })}>Rétablir le texte d&apos;origine</button>
          </div>
        )}
        <Champ id={`${fieldId}-signature`} label="Nom affiché (facultatif)">
          <input id={`${fieldId}-signature`} maxLength={40} placeholder="Sans nom : « Un bénéficiaire »" value={signature} onChange={(event) => setSignature(event.target.value)} />
        </Champ>
        <Champ id={`${fieldId}-context`} label="Sur (facultatif)">
          <input id={`${fieldId}-context`} maxLength={200} placeholder="Ex. : Accompagnement administratif" value={context} onChange={(event) => setContext(event.target.value)} />
        </Champ>
        <PhotoField photoUrl={photoUrl} signature={signature} onChoose={changePhoto} onError={setError}
          onRemove={() => confirmation.demander({
            titre: "Retirer la photo ?", libelleConfirmer: "Retirer",
            texte: "Le témoignage s'affichera avec l'initiale du nom (enregistrez ensuite).",
            caseAConfirmer: "Je confirme le retrait de la photo", action: () => changePhoto(null),
          })} />
        {newPhoto && (
          <div className="field-check">
            <input id={`${fieldId}-photo-consent`} type="checkbox" checked={isPhotoConsentGiven} onChange={(event) => { setIsPhotoConsentGiven(event.target.checked); setError(null); }} />
            <label htmlFor={`${fieldId}-photo-consent`}>La personne a donné son accord pour que sa photo soit publiée sur le site</label>
          </div>
        )}
        {!testimonial && (
          <div className="field-check">
            <input id={`${fieldId}-consent`} type="checkbox" checked={isConsentGiven} onChange={(event) => { setIsConsentGiven(event.target.checked); setError(null); }} />
            <label htmlFor={`${fieldId}-consent`}>La personne a donné son accord pour que ce témoignage soit publié sur le site</label>
          </div>
        )}
        {error && <Message type="erreur">{error}</Message>}
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn" disabled={isSaving}>{testimonial ? "Enregistrer la correction" : "Ajouter"}</button>
        </div>
      </form>
      {confirmation.fenetre}
    </>
  );
}
