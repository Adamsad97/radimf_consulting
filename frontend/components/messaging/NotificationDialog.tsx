"use client";

import { useId, useState, type FormEvent } from "react";
import { sendNotification } from "@/app/actions/conversations";
import BeneficiarySearch from "@/components/beneficiaries/BeneficiarySearch";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import type { Beneficiary } from "@/lib/beneficiaries";
import { getFullName } from "@/lib/person";

type Props = { isOpen: boolean; onClose: () => void; /** `summary` : à qui, et par où. */ onSent: (summary: string) => void };

/** Envoi d'une notification à un bénéficiaire : dans son espace personnel, et par e-mail en option. */
export default function NotificationDialog({ isOpen, onClose, onSent }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={isOpen} onFermer={onClose} titreId={titleId} className="modal modal-large">
      <NotificationForm titleId={titleId} onClose={onClose} onSent={onSent} />
    </Fenetre>
  );
}

function NotificationForm({ titleId, onClose, onSent }: Omit<Props, "isOpen"> & { titleId: string }) {
  const textId = useId();
  const checkboxId = useId();
  const [beneficiary, setBeneficiary] = useState<Beneficiary | null>(null);
  const [text, setText] = useState("");
  const [isEmailed, setIsEmailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!beneficiary) return setError("Choisissez le bénéficiaire.");
    const { hasAccount, email } = beneficiary;
    if (!hasAccount && !email) return setError(`${getFullName(beneficiary)} n'a ni compte en ligne ni adresse e-mail : contactez cette personne par téléphone.`);
    if (!hasAccount && !isEmailed) return setError(`${getFullName(beneficiary)} n'a pas de compte en ligne : cochez l'envoi par e-mail.`);
    if (isEmailed && !email) return setError(`${getFullName(beneficiary)} n'a pas d'adresse e-mail : décochez l'envoi par e-mail.`);
    if (!text.trim()) return setError("Écrivez le texte de la notification.");
    setIsSending(true);
    const sendError = await sendNotification({ beneficiaryId: beneficiary.id, text: text.trim(), isEmailed });
    setIsSending(false);
    if (sendError !== null) return setError(sendError);
    onSent(`Notification envoyée à ${getFullName(beneficiary)} (${[hasAccount && "son espace personnel", isEmailed && "e-mail"].filter(Boolean).join(" et ")}).`);
  }

  return (
    <form onSubmit={send} noValidate>
      <h2 id={titleId}>Envoyer une notification</h2>
      <BeneficiarySearch selection={{ chosenBeneficiary: beneficiary, onChoose: (newBeneficiary) => { setBeneficiary(newBeneficiary); setError(null); } }} />
      <Champ id={textId} label="Notification" requis>
        <textarea id={textId} maxLength={200} placeholder="Ex. : n'oubliez pas votre rendez-vous de jeudi à 10 h."
          value={text} onChange={(event) => { setText(event.target.value); setError(null); }} />
      </Champ>
      <p className="hint">Affichée dans son espace personnel, si la personne a un compte en ligne.</p>
      <div className="field-check">
        <input id={checkboxId} type="checkbox" checked={isEmailed} onChange={(event) => { setIsEmailed(event.target.checked); setError(null); }} />
        <label htmlFor={checkboxId}>Envoyer aussi par e-mail</label>
      </div>
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Annuler
        </button>
        <button type="submit" className="btn" disabled={isSending}>
          Envoyer la notification
        </button>
      </div>
    </form>
  );
}
