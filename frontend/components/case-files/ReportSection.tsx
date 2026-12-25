"use client";

import { useId, useState, type FormEvent } from "react";
import { publishReport } from "@/app/actions/case-files";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";
import { formatDate } from "@/lib/format-date-time";

/** Comptes rendus : rédigés par l'agent, visibles par le bénéficiaire. */
export default function ReportSection({ caseFile: { id, reports }, isEditable, feedback }: CaseFileSectionProps) {
  const titleId = useId();
  const textId = useId();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !text.trim()) return setError("Indiquez un titre et le contenu du compte rendu.");
    if (!await feedback.run(() => publishReport(id, title.trim(), text.trim()), "Compte rendu publié : le bénéficiaire peut le consulter dans son espace.")) return;
    setTitle("");
    setText("");
    setIsFormOpen(false);
  }

  return (
    <Section titre="Comptes rendus" aide="Visibles par le bénéficiaire.">
      {reports.length > 0 ? (
        <div className="comptes-rendus">
          {reports.map((report) => (
            <details key={report.id} className="compte-rendu">
              <summary>
                <span className="compte-rendu-titre">{report.title}</span>
                <span className="compte-rendu-date">{formatDate(report.createdAt)}</span>
              </summary>
              <p>{report.text}</p>
            </details>
          ))}
        </div>
      ) : (
        <Vide>Aucun compte rendu pour le moment.</Vide>
      )}
      {isEditable && !isFormOpen && (
        <button type="button" className="btn btn-outline" onClick={() => setIsFormOpen(true)}>
          Rédiger un compte rendu
        </button>
      )}
      {isEditable && isFormOpen && (
        <form className="form-ligne form-colonne" onSubmit={publish} noValidate>
          <Champ id={titleId} label="Titre" requis>
            <input id={titleId} placeholder="Ex. : rendez-vous du 26 novembre" maxLength={200} value={title}
              onChange={(event) => { setTitle(event.target.value); setError(null); }} />
          </Champ>
          <Champ id={textId} label="Contenu" requis>
            <textarea id={textId} value={text} onChange={(event) => { setText(event.target.value); setError(null); }} />
          </Champ>
          {error && <Message type="erreur">{error}</Message>}
          <div className="booking-actions">
            <button type="button" className="btn btn-outline" onClick={() => setIsFormOpen(false)}>
              Annuler
            </button>
            <button type="submit" className="btn" disabled={feedback.isRunning}>
              Publier le compte rendu
            </button>
          </div>
        </form>
      )}
    </Section>
  );
}
