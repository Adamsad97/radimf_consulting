"use client";

import { useEffect, useId, useState } from "react";
import { addParticipant, openWorkshopSession, recordAttendance, removeParticipant } from "@/app/actions/workshops";
import Fenetre from "@/components/ui/Fenetre";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";
import Message from "@/components/ui/Message";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import Vide from "@/components/ui/Vide";
import ParticipantRow from "@/components/workshops/ParticipantRow";
import RegistrationForm from "@/components/workshops/RegistrationForm";
import ReminderDialog from "@/components/workshops/ReminderDialog";
import { formatTimeSlot } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";
import { nombre } from "@/lib/texte";
import type { StaffWorkshopSession, WorkshopRegistration, WorkshopSessionDetails } from "@/lib/workshops";

type Props = {
  /** Session ouverte ; nul : fenêtre fermée. */
  session: StaffWorkshopSession | null;
  /** Une inscription a changé : la liste des sessions n'est plus à jour. */
  onChanged: () => void;
  onClose: () => void;
};

/**
 * Participants d'une session : inscrits et liste d'attente, inscription par l'agence (téléphone, accueil),
 * désinscription et relance avant la session ; présences le jour même et après.
 */
export default function ParticipantsDialog({ session, ...props }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={session !== null} onFermer={props.onClose} titreId={titleId} className="modal modal-large">
      {session && (
        <>
          <h2 id={titleId}>{session.isAttendanceOpen ? "Présences" : "Participants"} · {session.title}</h2>
          <LoadedParticipants {...props} sessionId={session.id} />
        </>
      )}
    </Fenetre>
  );
}

function LoadedParticipants({ sessionId, onChanged, onClose }: Omit<Props, "session"> & { sessionId: string }) {
  const [session, setSession] = useState<WorkshopSessionDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [readCount, setReadCount] = useState(0);

  useEffect(() => {
    let isOutdated = false;
    openWorkshopSession(sessionId).then((result) => {
      if (isOutdated) return;
      setError(result.error);
      if (result.error === null) setSession(result.data);
    });
    return () => { isOutdated = true; };
  }, [sessionId, readCount]);

  if (error) return <Message type="alerte">{error}</Message>;
  if (!session) return <Message type="info">Chargement…</Message>;
  return <Participants session={session} onClose={onClose} onChanged={() => { setReadCount((count) => count + 1); onChanged(); }} />;
}

function Participants({ session, onChanged, onClose }: { session: WorkshopSessionDetails; onChanged: () => void; onClose: () => void }) {
  const feedback = useActionFeedback();
  const [isAdding, setIsAdding] = useState(false);
  const [isReminding, setIsReminding] = useState(false);
  const [removedRegistration, setRemovedRegistration] = useState<WorkshopRegistration | null>(null);
  const { id, title, capacity, isOpen, isAttendanceOpen } = session;
  const canChange = isOpen && !isAttendanceOpen;
  const registered = session.registrations.filter(({ isOnWaitingList }) => !isOnWaitingList);
  const waiting = session.registrations.filter(({ isOnWaitingList }) => isOnWaitingList);
  const presentCount = registered.filter(({ attendance }) => attendance === "present").length;
  const absentCount = registered.filter(({ attendance }) => attendance === "absent").length;
  /** Personne qui obtient la place si `removedRegistration` est désinscrit. */
  const promoted = removedRegistration && !removedRegistration.isOnWaitingList ? waiting[0] : undefined;

  async function run(action: () => Promise<string | null>, successText: string) {
    await feedback.run(action, successText);
    onChanged();
  }

  const renderRow = (registration: WorkshopRegistration, index: number) => (
    <ParticipantRow key={registration.id} session={session} registration={registration} rank={index + 1} feedback={feedback}
      onRemove={() => setRemovedRegistration(registration)}
      onRecordAttendance={(attendance) => run(() => recordAttendance(id, registration.id, attendance), `Présence de ${getFullName(registration)} enregistrée.`)} />
  );

  return (
    <>
      {feedback.message}
      <h3 className="participants-title">
        Inscrits ({registered.length}/{capacity})
        {isAttendanceOpen && (
          <span className="participants-summary">
            {nombre(presentCount, "présent")} · {nombre(absentCount, "absent")} · {registered.length - presentCount - absentCount} à pointer
          </span>
        )}
      </h3>
      {registered.length > 0
        ? <ol className="participants">{registered.map(renderRow)}</ol>
        : <Vide>Personne n&apos;est encore inscrit.</Vide>}

      {waiting.length > 0 && (
        <>
          <h3 className="participants-title">Liste d&apos;attente ({waiting.length})</h3>
          <ol className="participants">{waiting.map((registration, index) => renderRow(registration, capacity + index))}</ol>
        </>
      )}

      {canChange && isAdding ? (
        <section className="new-participant" aria-label="Inscrire une personne">
          <h3 className="participants-title">Inscrire une personne (téléphone, accueil)</h3>
          <RegistrationForm fieldPrefix="agence" submitLabel="Inscrire" onCancel={() => setIsAdding(false)}
            onRegister={async (participant) => {
              const result = await addParticipant(id, participant);
              if (result.error !== null) return result.error;
              feedback.showSuccess(result.data.isOnWaitingList
                ? `Session complète : ${getFullName(participant)} est en liste d'attente.`
                : `${getFullName(participant)} est inscrit(e).`);
              setIsAdding(false);
              onChanged();
              return null;
            }} />
        </section>
      ) : (
        <div className="booking-actions">
          {canChange && <button type="button" className="btn" onClick={() => setIsAdding(true)}>+ Inscrire une personne</button>}
          {canChange && session.registrations.length > 0 && (
            <button type="button" className="btn btn-outline" onClick={() => setIsReminding(true)}>Relancer par e-mail</button>
          )}
          <button type="button" className="btn btn-outline" onClick={onClose}>Fermer</button>
        </div>
      )}

      {isReminding && (
        <ReminderDialog session={session} onClose={() => setIsReminding(false)}
          onSent={(message) => { feedback.showSuccess(message); setIsReminding(false); onChanged(); }} />
      )}
      <FenetreConfirmation ouvert={removedRegistration !== null} titre="Désinscrire cette personne ?" libelleConfirmer="Désinscrire" danger
        caseAConfirmer={removedRegistration ? `Je confirme la désinscription de ${getFullName(removedRegistration)}` : ""}
        onFermer={() => setRemovedRegistration(null)}
        onConfirmer={() => {
          if (!removedRegistration) return;
          setRemovedRegistration(null);
          void run(() => removeParticipant(id, removedRegistration.id), `${getFullName(removedRegistration)} est désinscrit(e).${
            promoted ? ` ${getFullName(promoted)} obtient la place libérée et sera prévenu(e).` : ""}`);
        }}>
        {removedRegistration && (
          <p>
            <strong>{getFullName(removedRegistration)}</strong> sera retiré(e) {removedRegistration.isOnWaitingList ? "de la liste d'attente" : "des inscrits"} de
            « {title} » ({formatTimeSlot(session)}) et prévenu(e) par e-mail.
            {promoted && ` ${getFullName(promoted)}, premier(e) de la liste d'attente, obtiendra la place.`}
          </p>
        )}
      </FenetreConfirmation>
    </>
  );
}
