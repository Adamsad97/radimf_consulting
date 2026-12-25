"use client";

import { useId, useState, type FormEvent } from "react";
import { sendSurvey } from "@/app/actions/surveys";
import BeneficiarySearch from "@/components/beneficiaries/BeneficiarySearch";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import type { Beneficiary } from "@/lib/beneficiaries";
import { formatDay } from "@/lib/format-date-time";
import { apercu } from "@/lib/modeles-messages";
import { getFullName } from "@/lib/person";
import type { SurveyWorkshop } from "@/lib/surveys";
import { nombre } from "@/lib/texte";

const recipientTypes = { workshop: "Les participants présents d'un atelier", beneficiary: "Un bénéficiaire" };
type RecipientType = keyof typeof recipientTypes;
/** Message automatique « Questionnaire de satisfaction » (Paramétrage), avec ses variables entre accolades. */
export type SurveyMessage = { subject: string; body: string };
type Props = { workshops: SurveyWorkshop[]; message: SurveyMessage; onSent: (text: string) => void };

/** Envoi manuel de l'enquête par e-mail : aux participants présents d'un atelier, ou à un bénéficiaire. Chacun reçoit son lien personnel. */
export default function SurveySendingDialog({ onSent, ...props }: Props) {
  const titleId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => setIsOpen(true)}>Envoyer le questionnaire par e-mail</button>
      <Fenetre ouvert={isOpen} onFermer={close} titreId={titleId} className="modal modal-large">
        <SurveySendingForm {...props} titleId={titleId} onClose={close} onSent={(text) => { close(); onSent(text); }} />
      </Fenetre>
    </>
  );
}

/** Formulaire remonté à chaque ouverture : il repart vide. */
function SurveySendingForm({ titleId, workshops, message, onClose, onSent }: Props & { titleId: string; onClose: () => void }) {
  const recipientTypeId = useId();
  const workshopFieldId = useId();
  const [recipientType, setRecipientType] = useState<RecipientType>("workshop");
  const [workshopId, setWorkshopId] = useState(workshops[0]?.id ?? "");
  const [beneficiary, setBeneficiary] = useState<Beneficiary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const recipientCount = recipientType === "workshop"
    ? workshops.find(({ id }) => id === workshopId)?.recipientCount ?? 0
    : Number(Boolean(beneficiary?.email));

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (recipientCount === 0) {
      return setError(recipientType === "workshop"
        ? "Aucune personne notée présente n'attend le questionnaire : pointez d'abord les présences."
        : "Choisissez un bénéficiaire qui a une adresse e-mail.");
    }
    setIsSending(true);
    const result = await sendSurvey(recipientType === "beneficiary" && beneficiary ? { beneficiaryId: beneficiary.id } : { workshopSessionId: workshopId });
    setIsSending(false);
    if (result.error === null) onSent(`Questionnaire envoyé par e-mail à ${nombre(result.data.recipientCount, "personne")}.`);
    else setError(result.error);
  }

  return (
    <form onSubmit={send} noValidate>
      <h2 id={titleId}>Envoyer le questionnaire par e-mail</h2>
      <fieldset className="permissions">
        <legend className="recherche-label">Destinataires</legend>
        {(Object.entries(recipientTypes) as [RecipientType, string][]).map(([type, label]) => (
          <div key={type} className="field-check permission">
            <input id={`${recipientTypeId}-${type}`} type="radio" name={recipientTypeId} checked={recipientType === type}
              onChange={() => { setRecipientType(type); setError(null); }} />
            <label htmlFor={`${recipientTypeId}-${type}`}>{label}</label>
          </div>
        ))}
      </fieldset>
      {recipientType === "beneficiary" && (
        <BeneficiarySearch selection={{ chosenBeneficiary: beneficiary, onChoose: (chosen) => { setBeneficiary(chosen); setError(null); } }} />
      )}
      {recipientType === "workshop" && workshops.length > 0 && (
        <Champ id={workshopFieldId} label="Atelier">
          <select id={workshopFieldId} value={workshopId} onChange={(event) => { setWorkshopId(event.target.value); setError(null); }}>
            {workshops.map(({ id, title, day }) => <option key={id} value={id}>{title} · {formatDay(day)}</option>)}
          </select>
        </Champ>
      )}
      <p className="hint" aria-live="polite">
        {recipientCount > 0 ? `${nombre(recipientCount, "personne recevra", "personnes recevront")} l'e-mail.`
          : beneficiary && recipientType === "beneficiary" ? `${getFullName(beneficiary)} n'a pas d'adresse e-mail.` : "Aucun destinataire pour le moment."}
      </p>
      <div className="annonce-apercu">
        <p className="recherche-label">E-mail envoyé (modifiable dans Paramétrage › Messages automatiques)</p>
        <div className="envoi-corps">
          <strong>{apercu(message.subject)}</strong>
          {"\n\n"}{apercu(message.body)}
        </div>
      </div>
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="submit" className="btn" disabled={isSending}>Envoyer{recipientCount > 0 ? ` à ${nombre(recipientCount, "personne")}` : ""}</button>
      </div>
    </form>
  );
}
