"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Interrupteur from "@/components/ui/Interrupteur";
import Message from "@/components/ui/Message";
import { findQuestionError, questionTypes, type QuestionType, type SurveyQuestion } from "@/lib/surveys";

type Props = {
  /** Nul : fermée ; « new » : ajout ; sinon : question à modifier. */
  question: SurveyQuestion | "new" | null;
  onClose: () => void;
  /** Renvoie l'erreur à afficher, ou null. */
  onSave: (question: SurveyQuestion) => Promise<string | null>;
};

/** Ajout ou modification d'une question de l'enquête. */
export default function QuestionDialog({ question, onClose, onSave }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={question !== null} onFermer={onClose} titreId={titleId}>
      {question && <QuestionForm question={question === "new" ? null : question} titleId={titleId} onClose={onClose} onSave={onSave} />}
    </Fenetre>
  );
}

function QuestionForm({ question, titleId, onClose, onSave }: Omit<Props, "question"> & { question: SurveyQuestion | null; titleId: string }) {
  const textId = useId();
  const typeId = useId();
  const optionsId = useId();
  const [text, setText] = useState(question?.text ?? "");
  const [type, setType] = useState<QuestionType>(question?.type ?? "rating");
  const [optionLines, setOptionLines] = useState((question?.options ?? []).join("\n"));
  const [isRequired, setIsRequired] = useState(question?.isRequired ?? true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newQuestion: SurveyQuestion = {
      id: question?.id ?? crypto.randomUUID(), text: text.trim(), type, isRequired,
      options: type === "choice" ? optionLines.split("\n").map((option) => option.trim()).filter(Boolean) : [],
    };
    const inputError = findQuestionError(newQuestion);
    if (inputError) return setError(inputError);
    setIsSaving(true);
    setError(await onSave(newQuestion));
    setIsSaving(false);
  }

  return (
    <form onSubmit={save} noValidate>
      <h2 id={titleId}>{question ? "Modifier la question" : "Nouvelle question"}</h2>
      <Champ id={textId} label="Question" requis>
        <input id={textId} maxLength={150} placeholder="Ex. : Le délai pour obtenir un rendez-vous vous a-t-il convenu ?" value={text}
          onChange={(event) => { setText(event.target.value); setError(null); }} />
      </Champ>
      <Champ id={typeId} label="Type de réponse">
        <select id={typeId} value={type} onChange={(event) => { setType(event.target.value as QuestionType); setError(null); }}>
          {Object.entries(questionTypes).map(([possibleType, label]) => <option key={possibleType} value={possibleType}>{label}</option>)}
        </select>
      </Champ>
      {type === "choice" && (
        <Champ id={optionsId} label="Options proposées (une par ligne)" requis>
          <textarea id={optionsId} rows={4} placeholder={"Très satisfait\nSatisfait\nPeu satisfait"} value={optionLines}
            onChange={(event) => { setOptionLines(event.target.value); setError(null); }} />
        </Champ>
      )}
      <Interrupteur libelle="Réponse obligatoire" actif={isRequired} etats={{ actif: "Oui", inactif: "Non" }} onChange={setIsRequired} />
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="submit" className="btn" disabled={isSaving}>{question ? "Enregistrer" : "Ajouter la question"}</button>
      </div>
    </form>
  );
}
