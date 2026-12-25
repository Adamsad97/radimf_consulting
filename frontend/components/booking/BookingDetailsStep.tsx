import { useId, type FormEvent } from "react";
import type { useContactDetailsForm } from "@/components/forms/useContactDetailsForm";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";

/** Limite de l'API. */
const MAXIMUM_NOTES_LENGTH = 2000;

type Props = {
  /** null pour une personne connectée : seules les précisions lui sont demandées. */
  form: ReturnType<typeof useContactDetailsForm> | null;
  notes: string;
  onNotesChange: (notes: string) => void;
  onBack: () => void;
  onContinue: () => void;
};

/** Étape 3 : coordonnées de la personne et précisions sur sa demande. */
export default function BookingDetailsStep({ form, notes, onNotesChange, onBack, onContinue }: Props) {
  const notesFieldId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || form.validate()) onContinue();
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2>{form ? "Vos coordonnées" : "Votre demande"}</h2>
      {form?.fields}
      <Champ id={notesFieldId} label="Précisions (facultatif)">
        <textarea id={notesFieldId} placeholder="Expliquez brièvement votre demande" maxLength={MAXIMUM_NOTES_LENGTH} value={notes}
          onChange={(event) => onNotesChange(event.target.value)} />
      </Champ>
      {form?.error && <Message type="erreur">{form.error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onBack}>
          Retour
        </button>
        <button type="submit" className="btn">
          Continuer
        </button>
      </div>
    </form>
  );
}
