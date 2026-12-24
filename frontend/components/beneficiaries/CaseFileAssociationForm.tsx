"use client";

import { useId, useState, type FormEvent } from "react";
import { associateWithCaseFile, openCaseFile } from "@/app/actions/beneficiaries";
import type { CaseFileAssociationProps } from "@/components/beneficiaries/CaseFileAssociation";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import type { CaseFileSummary } from "@/lib/beneficiaries";

type Props = Pick<CaseFileAssociationProps, "beneficiaryId" | "caseFileTypes" | "onAssociated"> & {
  availableCaseFiles: CaseFileSummary[];
  onCancel: () => void;
};

const modes = { existing: "Dossier existant", new: "Nouveau dossier" };
type Mode = keyof typeof modes;

/** Associer le bénéficiaire à un dossier existant, ou ouvrir un nouveau dossier. */
export default function CaseFileAssociationForm({ beneficiaryId, availableCaseFiles, caseFileTypes, onAssociated, onCancel }: Props) {
  const caseFileFieldId = useId();
  const typeFieldId = useId();
  const [mode, setMode] = useState<Mode>(availableCaseFiles.length ? "existing" : "new");
  const [caseFileId, setCaseFileId] = useState(availableCaseFiles[0]?.id ?? "");
  const [caseFileTypeId, setCaseFileTypeId] = useState(caseFileTypes[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  /** Message d'erreur, ou null si le dossier est ouvert ou associé. */
  async function save(): Promise<string | null> {
    if (mode === "existing") {
      const { error: associationError } = await associateWithCaseFile(beneficiaryId, caseFileId);
      if (associationError !== null) return associationError;
      onAssociated(`Bénéficiaire associé au dossier ${availableCaseFiles.find(({ id }) => id === caseFileId)?.reference}.`);
      return null;
    }
    const result = await openCaseFile(beneficiaryId, caseFileTypeId);
    if (result.error !== null) return result.error;
    onAssociated(`Nouveau dossier ${result.data.reference} ouvert : ${caseFileTypes.find(({ id }) => id === caseFileTypeId)?.name}.`);
    return null;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError(await save());
    setIsSaving(false);
  }

  return (
    <form className="form-ligne form-colonne" onSubmit={submit}>
      <div className="onglets" role="radiogroup" aria-label="Type d'association">
        {(Object.keys(modes) as Mode[]).map((possibleMode) => (
          <label key={possibleMode} className={mode === possibleMode ? "onglet onglet-actif" : "onglet"}>
            <input type="radio" name="case-file-mode" className="texte-masque" checked={mode === possibleMode}
              disabled={possibleMode === "existing" && availableCaseFiles.length === 0} onChange={() => setMode(possibleMode)} />
            {modes[possibleMode]}
          </label>
        ))}
      </div>

      {mode === "existing" ? (
        <Champ id={caseFileFieldId} label="Dossier" requis>
          <select id={caseFileFieldId} value={caseFileId} onChange={(event) => setCaseFileId(event.target.value)}>
            {availableCaseFiles.map(({ id, reference, title }) => <option key={id} value={id}>{reference} · {title}</option>)}
          </select>
        </Champ>
      ) : (
        <Champ id={typeFieldId} label="Type de dossier" requis>
          <select id={typeFieldId} value={caseFileTypeId} onChange={(event) => setCaseFileTypeId(event.target.value)}>
            {caseFileTypes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </Champ>
      )}

      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onCancel}>
          Annuler
        </button>
        <button type="submit" className="btn" disabled={isSaving}>
          {mode === "existing" ? "Associer" : "Ouvrir le dossier"}
        </button>
      </div>
    </form>
  );
}
