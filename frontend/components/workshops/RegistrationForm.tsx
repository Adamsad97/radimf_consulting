"use client";

import { useId, useState, type FormEvent } from "react";
import { useContactDetailsForm } from "@/components/forms/useContactDetailsForm";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import type { NewParticipant } from "@/lib/workshops";

type Props = {
  /** Début de l'identifiant des champs dans la page. */
  fieldPrefix: string;
  /** Bénéficiaire connecté : l'API connaît ses coordonnées, seul le besoin particulier est demandé. */
  isSignedIn?: boolean;
  submitLabel: string;
  onCancel: () => void;
  /** Renvoie l'erreur à afficher, ou null. */
  onRegister: (participant: NewParticipant) => Promise<string | null>;
};

/** Inscription à un atelier, en ligne ou par l'agence : le téléphone et le besoin particulier sont facultatifs. */
export default function RegistrationForm({ fieldPrefix, isSignedIn = false, submitLabel, onCancel, onRegister }: Props) {
  const specialNeedsId = useId();
  const form = useContactDetailsForm({ fieldPrefix, optionalField: "phoneNumber", missingText: "Renseignez le nom, le prénom et l'adresse e-mail." });
  const [specialNeeds, setSpecialNeeds] = useState("");
  const [isSending, setIsSending] = useState(false);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isSignedIn && !form.validate()) return;
    setIsSending(true);
    form.setError(await onRegister({ ...form.contactDetails, specialNeeds: specialNeeds.trim() }));
    setIsSending(false);
  }

  return (
    <form onSubmit={register} noValidate>
      {!isSignedIn && form.fields}
      <Champ id={specialNeedsId} label="Besoin particulier (facultatif)">
        <textarea id={specialNeedsId} rows={2} maxLength={200} value={specialNeeds} placeholder="Ex. : accès en fauteuil roulant, interprète, venue avec un enfant…"
          onChange={(event) => setSpecialNeeds(event.target.value)} />
      </Champ>
      <p className="champ-aide">
        {isSignedIn ? "L'adresse e-mail de votre compte" : "L'adresse e-mail"} sert à confirmer l&apos;inscription, à envoyer un rappel la veille et à prévenir si une place se libère.
      </p>
      {form.error && <Message type="erreur">{form.error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onCancel}>Annuler</button>
        <button type="submit" className="btn" disabled={isSending}>{submitLabel}</button>
      </div>
    </form>
  );
}
