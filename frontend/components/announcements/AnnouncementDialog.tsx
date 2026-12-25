"use client";

import { useId, useState, type FormEvent } from "react";
import AnnouncementBanner from "@/components/announcements/AnnouncementBanner";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import {
  announcementAudiences, announcementLevels, findAnnouncementError,
  type Announcement, type AnnouncementAudience, type AnnouncementDetails, type AnnouncementLevel,
} from "@/lib/announcements";
import { getToday } from "@/lib/calendar";

type Props = {
  /** Nul : fermée ; « new » : création ; sinon : annonce à modifier. */
  announcement: Announcement | "new" | null;
  onClose: () => void;
  /** Renvoie l'erreur à afficher, ou null. */
  onSave: (details: AnnouncementDetails) => Promise<string | null>;
};

/** Création ou modification d'une annonce, avec l'aperçu du bandeau tel qu'il s'affichera. */
export default function AnnouncementDialog({ announcement, onClose, onSave }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={announcement !== null} onFermer={onClose} titreId={titleId} className="modal modal-large">
      {announcement && <AnnouncementForm announcement={announcement === "new" ? null : announcement} titleId={titleId} onClose={onClose} onSave={onSave} />}
    </Fenetre>
  );
}

function AnnouncementForm({ announcement, titleId, onClose, onSave }: Omit<Props, "announcement"> & { announcement: Announcement | null; titleId: string }) {
  const fieldIds = { text: useId(), level: useId(), audience: useId(), firstDay: useId(), lastDay: useId(), linkLabel: useId(), linkPath: useId() };
  const [values, setValues] = useState({
    text: announcement?.text ?? "",
    level: announcement?.level ?? ("information" as AnnouncementLevel),
    audience: announcement?.audience ?? ("everyone" as AnnouncementAudience),
    firstDay: announcement?.firstDay ?? getToday(),
    lastDay: announcement?.lastDay ?? "",
    linkLabel: announcement?.linkLabel ?? "",
    linkPath: announcement?.linkPath ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const change = (changes: Partial<typeof values>) => { setValues({ ...values, ...changes }); setError(null); };
  const details: AnnouncementDetails = {
    ...values, text: values.text.trim(), linkLabel: values.linkLabel.trim() || null, linkPath: values.linkPath.trim() || null,
  };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const inputError = findAnnouncementError(details);
    if (inputError) return setError(inputError);
    setIsSaving(true);
    setError(await onSave(details));
    setIsSaving(false);
  }

  return (
    <form onSubmit={save} noValidate>
      <h2 id={titleId}>{announcement ? "Modifier l'annonce" : "Nouvelle annonce"}</h2>
      <Champ id={fieldIds.text} label="Texte de l'annonce" requis>
        <textarea id={fieldIds.text} rows={3} maxLength={200} value={values.text} placeholder="Ex. : l'agence sera fermée le 24 décembre après-midi."
          onChange={(event) => change({ text: event.target.value })} />
      </Champ>
      <div className="form-ligne">
        <Champ id={fieldIds.level} label="Niveau">
          <select id={fieldIds.level} value={values.level} onChange={(event) => change({ level: event.target.value as AnnouncementLevel })}>
            {Object.entries(announcementLevels).map(([level, label]) => <option key={level} value={level}>{label}</option>)}
          </select>
        </Champ>
        <Champ id={fieldIds.audience} label="Afficher pour">
          <select id={fieldIds.audience} value={values.audience} onChange={(event) => change({ audience: event.target.value as AnnouncementAudience })}>
            {Object.entries(announcementAudiences).map(([audience, label]) => <option key={audience} value={audience}>{label}</option>)}
          </select>
        </Champ>
        <Champ id={fieldIds.firstDay} label="Du" requis>
          <input id={fieldIds.firstDay} type="date" value={values.firstDay} onChange={(event) => change({ firstDay: event.target.value })} />
        </Champ>
        <Champ id={fieldIds.lastDay} label="Au" requis>
          <input id={fieldIds.lastDay} type="date" min={values.firstDay || undefined} value={values.lastDay} onChange={(event) => change({ lastDay: event.target.value })} />
        </Champ>
      </div>
      <div className="form-ligne">
        <Champ id={fieldIds.linkLabel} label="Lien (facultatif) : texte">
          <input id={fieldIds.linkLabel} maxLength={40} placeholder="Ex. : Voir les ateliers" value={values.linkLabel}
            onChange={(event) => change({ linkLabel: event.target.value })} />
        </Champ>
        <Champ id={fieldIds.linkPath} label="Adresse de la page">
          <input id={fieldIds.linkPath} maxLength={200} placeholder="/ateliers" value={values.linkPath} onChange={(event) => change({ linkPath: event.target.value })} />
        </Champ>
      </div>

      {details.text && (
        <div className="preview-box">
          <p className="recherche-label">Aperçu</p>
          <AnnouncementBanner announcement={details} />
        </div>
      )}
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="submit" className="btn" disabled={isSaving}>{announcement ? "Enregistrer" : "Publier l'annonce"}</button>
      </div>
    </form>
  );
}
