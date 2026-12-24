"use client";

import { useId, useState, type FormEvent } from "react";
import { useContactDetailsForm } from "@/components/forms/useContactDetailsForm";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import type { ContactDetails } from "@/lib/person";

type Props = {
  /** Coordonnées complètes à modifier ; null = fenêtre fermée. */
  contactDetails: ContactDetails | null;
  onClose: () => void;
  /** Renvoie un message d'erreur, ou null si les coordonnées sont enregistrées. */
  onSave: (contactDetails: ContactDetails) => Promise<string | null>;
};

/** Modification des coordonnées d'un bénéficiaire. */
export default function ContactDetailsDialog({ contactDetails, onClose, onSave }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={contactDetails !== null} onFermer={onClose} titreId={titleId}>
      {contactDetails && <ContactDetailsForm titleId={titleId} initialValues={contactDetails} onClose={onClose} onSave={onSave} />}
    </Fenetre>
  );
}

function ContactDetailsForm({ titleId, initialValues, onClose, onSave }: Omit<Props, "contactDetails"> & { titleId: string; initialValues: ContactDetails }) {
  const [isSaving, setIsSaving] = useState(false);
  const form = useContactDetailsForm({
    fieldPrefix: "beneficiary", initialValues, optionalField: "email", missingText: "Le nom, le prénom et le téléphone sont obligatoires.",
  });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.validate()) return;
    setIsSaving(true);
    form.setError(await onSave(form.contactDetails));
    setIsSaving(false);
  }

  return (
    <form onSubmit={save} noValidate>
      <h2 id={titleId}>Modifier les coordonnées</h2>
      {form.fields}
      {form.error && <Message type="erreur">{form.error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Annuler
        </button>
        <button type="submit" className="btn" disabled={isSaving}>
          {isSaving ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
