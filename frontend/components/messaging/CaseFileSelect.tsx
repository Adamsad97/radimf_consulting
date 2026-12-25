"use client";

import { useId } from "react";
import Champ from "@/components/ui/Champ";
import type { CaseFileChoice } from "@/lib/conversations";

type Props = {
  label: string;
  caseFiles: CaseFileChoice[];
  value: string;
  isRequired?: boolean;
  onChange: (caseFileId: string) => void;
};

/** Choix d'une démarche en cours. */
export default function CaseFileSelect({ label, caseFiles, value, isRequired = false, onChange }: Props) {
  const fieldId = useId();
  return (
    <Champ id={fieldId} label={label} requis={isRequired}>
      <select id={fieldId} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="" disabled={isRequired}>{isRequired ? "Choisir une démarche" : "Aucune en particulier"}</option>
        {caseFiles.map(({ id, reference, title }) => <option key={id} value={id}>{title} ({reference})</option>)}
      </select>
    </Champ>
  );
}
