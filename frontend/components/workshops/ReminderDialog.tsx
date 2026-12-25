"use client";

import { useId, useState } from "react";
import { remindParticipants } from "@/app/actions/workshops";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { formatDateTime, formatTimeSlot } from "@/lib/format-date-time";
import { nombre } from "@/lib/texte";
import { MAXIMUM_REMINDER_LENGTH, reminderRecipients, type ReminderRecipients, type WorkshopSession, type WorkshopSessionDetails } from "@/lib/workshops";

/** « jeudi 10 décembre 2026 · 14 h – 16 h » (en milieu de phrase). */
const describeTimeSlot = (session: WorkshopSession) => formatTimeSlot(session).replace(/^./, (firstLetter) => firstLetter.toLowerCase());
/** L'e-mail commence déjà par « Bonjour » et le prénom de la personne. */
const getInitialText = (session: WorkshopSession, recipients: ReminderRecipients) => recipients === "waiting"
  ? `Vous êtes toujours en liste d'attente pour l'atelier « ${session.title} » (${describeTimeSlot(session)}). Nous vous écrirons dès qu'une place se libère.`
  : `Nous vous rappelons l'atelier « ${session.title} » : ${describeTimeSlot(session)}, ${session.location}. Empêché(e) ? Prévenez-nous pour libérer votre place.`;

type Props = { session: WorkshopSessionDetails; onClose: () => void; onSent: (message: string) => void };

/**
 * Relance manuelle par e-mail, en plus du rappel automatique de la veille : destinataires au choix, message modifiable,
 * date de la dernière relance pour éviter les envois en double.
 */
export default function ReminderDialog({ session, onClose, onSent }: Props) {
  const titleId = useId();
  const groupId = useId();
  const textId = useId();
  const [recipients, setRecipients] = useState<ReminderRecipients>("registered");
  const [text, setText] = useState(getInitialText(session, "registered"));
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const { registeredCount, waitingCount, lastManualReminder } = session;
  const counts: Record<ReminderRecipients, number> = { registered: registeredCount, waiting: waitingCount, everyone: registeredCount + waitingCount };

  function choose(newRecipients: ReminderRecipients) {
    // Le message suit le choix tant qu'il n'a pas été modifié à la main.
    if (text === getInitialText(session, recipients)) setText(getInitialText(session, newRecipients));
    setRecipients(newRecipients);
  }

  async function send() {
    if (!text.trim()) return setError("Écrivez le message de la relance.");
    setIsSending(true);
    const result = await remindParticipants(session.id, recipients, text.trim());
    setIsSending(false);
    if (result.error === null) onSent(`Relance envoyée par e-mail à ${nombre(result.data.recipientCount, "personne")}.`);
    else setError(result.error);
  }

  return (
    <Fenetre ouvert onFermer={onClose} titreId={titleId}>
      <h2 id={titleId}>Relancer par e-mail</h2>
      {lastManualReminder && (
        <p className="champ-aide">
          Dernière relance : le {formatDateTime(lastManualReminder.sentAt)}, par {lastManualReminder.authorName} ({nombre(lastManualReminder.recipientCount, "personne")}).
        </p>
      )}
      <fieldset className="permissions">
        <legend className="recherche-label">Destinataires</legend>
        {(Object.entries(reminderRecipients) as [ReminderRecipients, string][]).filter(([choice]) => counts[choice] > 0).map(([choice, label]) => (
          <div key={choice} className="field-check permission">
            <input id={`${groupId}-${choice}`} type="radio" name={groupId} checked={recipients === choice} onChange={() => choose(choice)} />
            <label htmlFor={`${groupId}-${choice}`}>{label} ({counts[choice]})</label>
          </div>
        ))}
      </fieldset>
      <Champ id={textId} label="Message" requis>
        <textarea id={textId} rows={4} maxLength={MAXIMUM_REMINDER_LENGTH} value={text} onChange={(event) => { setText(event.target.value); setError(null); }} />
      </Champ>
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="button" className="btn" disabled={isSending} onClick={send}>
          Envoyer à {nombre(counts[recipients], "personne")}
        </button>
      </div>
    </Fenetre>
  );
}
