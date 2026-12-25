import { revealParticipantField } from "@/app/actions/workshops";
import RevealableValue from "@/components/ui/RevealableValue";
import type { ActionFeedback } from "@/components/ui/useActionFeedback";
import { formatPhoneNumber, getFullName } from "@/lib/person";
import type { ParticipantPrivateField, WorkshopAttendance, WorkshopRegistration, WorkshopSessionDetails } from "@/lib/workshops";

const attendanceLabels: Record<WorkshopAttendance, string> = { present: "Présent", absent: "Absent" };

type Props = {
  session: WorkshopSessionDetails;
  registration: WorkshopRegistration;
  rank: number;
  feedback: ActionFeedback;
  onRecordAttendance: (attendance: WorkshopAttendance) => void;
  onRemove: () => void;
};

/** Une personne inscrite ou en attente : coordonnées masquées, besoin particulier, et désinscription ou présence selon la date. */
export default function ParticipantRow({ session, registration, rank, feedback, onRecordAttendance, onRemove }: Props) {
  const { id, maskedEmail, maskedPhoneNumber, specialNeeds, isAddedByAgency, isOnWaitingList, attendance } = registration;
  const fullName = getFullName(registration);

  async function reveal(field: ParticipantPrivateField): Promise<string | null> {
    const result = await revealParticipantField(session.id, id, field);
    if (result.error === null) return result.data.value;
    feedback.showError(result.error);
    return null;
  }

  return (
    <li className="participant">
      <span className="participant-rank">{rank}</span>
      <span className="participant-name">
        {fullName}
        {isAddedByAgency && <span className="participant-origin">inscrit(e) par l&apos;agence</span>}
        <span className="participant-contact">
          <span className="participant-detail">
            <RevealableValue maskedValue={maskedEmail} description={`l'e-mail de ${fullName}`} onReveal={() => reveal("email")} />
          </span>
          {maskedPhoneNumber && (
            <span className="participant-detail">
              <RevealableValue maskedValue={formatPhoneNumber(maskedPhoneNumber)} description={`le téléphone de ${fullName}`}
                onReveal={async () => formatPhoneNumber((await reveal("phoneNumber")) ?? "") || null} />
            </span>
          )}
        </span>
        {specialNeeds && <span className="participant-needs">Besoin : {specialNeeds}</span>}
      </span>
      {session.isAttendanceOpen && !isOnWaitingList && (
        <span className="participant-attendance" role="group" aria-label={`Présence de ${fullName}`}>
          {(Object.entries(attendanceLabels) as [WorkshopAttendance, string][]).map(([choice, label]) => (
            <button key={choice} type="button" aria-pressed={attendance === choice} className={`attendance attendance-${choice}`}
              disabled={feedback.isRunning} onClick={() => onRecordAttendance(choice)}>
              {label}
            </button>
          ))}
        </span>
      )}
      {session.isOpen && !session.isAttendanceOpen && <button type="button" className="file-action file-action-danger" onClick={onRemove}>Désinscrire</button>}
    </li>
  );
}
