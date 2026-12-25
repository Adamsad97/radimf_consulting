"use client";

import { useId, useState, type FormEvent } from "react";
import { scheduleSession, updateSession } from "@/app/actions/workshops";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { maintenantIso } from "@/lib/dates";
import { getFullName, type PersonName } from "@/lib/person";
import { MAXIMUM_CAPACITY, type NewWorkshopSession, type StaffWorkshopSession } from "@/lib/workshops";

export type Facilitator = PersonName & { id: string };
type Props = {
  /** Nul : fermée ; « new » : création ; sinon : session à modifier. */
  session: StaffWorkshopSession | "new" | null;
  /** Agents en activité. */
  facilitators: Facilitator[];
  onClose: () => void;
  onSaved: () => void;
};

/** Création ou modification d'une session d'atelier. */
export default function SessionDialog({ session, ...props }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={session !== null} onFermer={props.onClose} titreId={titleId} className="modal modal-large">
      {session && <SessionForm {...props} titleId={titleId} session={session === "new" ? null : session} />}
    </Fenetre>
  );
}

function findError({ title, day, startTime, endTime, location, capacity, facilitatorId }: NewWorkshopSession, registeredCount: number): string | null {
  if (!title) return "Donnez un titre à l'atelier.";
  if (!day || !startTime || !endTime) return "Indiquez la date et les horaires.";
  if (endTime <= startTime) return "L'heure de fin doit être après l'heure de début.";
  if (`${day}T${startTime}` <= maintenantIso()) return "Choisissez une date à venir.";
  if (!location) return "Indiquez le lieu.";
  if (!facilitatorId) return "Choisissez l'agent qui anime l'atelier.";
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > MAXIMUM_CAPACITY) return `Indiquez un nombre de places entre 1 et ${MAXIMUM_CAPACITY}.`;
  if (capacity < registeredCount) return `${registeredCount} personnes sont déjà inscrites : gardez au moins ${registeredCount} places.`;
  return null;
}

function SessionForm({ titleId, session, facilitators, onClose, onSaved }: Omit<Props, "session"> & { titleId: string; session: StaffWorkshopSession | null }) {
  const fieldId = useId();
  const [values, setValues] = useState<NewWorkshopSession>({
    title: session?.title ?? "", description: session?.description ?? "", day: session?.day ?? "",
    startTime: session?.startTime ?? "14:00", endTime: session?.endTime ?? "16:00", location: session?.location ?? "Agence RADIMF, Poitiers",
    capacity: session?.capacity ?? 8, facilitatorId: session?.facilitatorId ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isKnownFacilitator = !session || facilitators.some(({ id }) => id === session.facilitatorId);

  const change = (changes: Partial<NewWorkshopSession>) => { setValues({ ...values, ...changes }); setError(null); };
  const getFieldProps = (name: Exclude<keyof NewWorkshopSession, "capacity">) => ({
    id: `${fieldId}-${name}`, value: values[name], onChange: (event: { target: { value: string } }) => change({ [name]: event.target.value }),
  });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newSession = { ...values, title: values.title.trim(), description: values.description.trim(), location: values.location.trim() };
    const inputError = findError(newSession, session?.registeredCount ?? 0);
    if (inputError) return setError(inputError);
    setIsSaving(true);
    const saveError = await (session ? updateSession(session.id, newSession) : scheduleSession(newSession));
    setIsSaving(false);
    if (saveError === null) onSaved();
    else setError(saveError);
  }

  return (
    <form onSubmit={save} noValidate>
      <h2 id={titleId}>{session ? "Modifier la session" : "Nouvelle session d'atelier"}</h2>
      <Champ id={`${fieldId}-title`} label="Titre de l'atelier" requis>
        <input {...getFieldProps("title")} maxLength={80} placeholder="Ex. : Mes démarches en ligne" />
      </Champ>
      <Champ id={`${fieldId}-description`} label="Programme (facultatif)">
        <textarea {...getFieldProps("description")} rows={2} maxLength={250} />
      </Champ>
      <div className="form-ligne">
        <Champ id={`${fieldId}-day`} label="Date" requis><input type="date" {...getFieldProps("day")} /></Champ>
        <Champ id={`${fieldId}-startTime`} label="De" requis><input type="time" {...getFieldProps("startTime")} /></Champ>
        <Champ id={`${fieldId}-endTime`} label="À" requis><input type="time" {...getFieldProps("endTime")} /></Champ>
        <Champ id={`${fieldId}-capacity`} label="Places" requis>
          <input id={`${fieldId}-capacity`} type="number" min={1} max={MAXIMUM_CAPACITY} value={values.capacity || ""}
            onChange={(event) => change({ capacity: Number(event.target.value) })} />
        </Champ>
      </div>
      <div className="form-ligne">
        <Champ id={`${fieldId}-location`} label="Lieu" requis><input {...getFieldProps("location")} maxLength={200} placeholder="Agence, salle, en visioconférence…" /></Champ>
        <Champ id={`${fieldId}-facilitatorId`} label="Animé par" requis>
          <select {...getFieldProps("facilitatorId")}>
            <option value="" disabled>Choisir un agent</option>
            {!isKnownFacilitator && <option value={session.facilitatorId}>{session.facilitatorName}</option>}
            {facilitators.map((facilitator) => <option key={facilitator.id} value={facilitator.id}>{getFullName(facilitator)}</option>)}
          </select>
        </Champ>
      </div>
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="submit" className="btn" disabled={isSaving}>{session ? "Enregistrer" : "Programmer la session"}</button>
      </div>
    </form>
  );
}
