"use client";

import { useEffect, useState } from "react";
import { createDraft, type DocumentDraft } from "@/lib/document-draft";

/** Un seul fichier choisi avant l'envoi. */
export function useDocumentDraft() {
  const [draft, setDraft] = useState<DocumentDraft | null>(null);
  // Libère l'adresse locale de l'aperçu quand le fichier change ou que l'on quitte la page.
  useEffect(() => () => { if (draft) URL.revokeObjectURL(draft.url); }, [draft]);
  return { draft, choose: (file: File) => setDraft(createDraft(file)), clear: () => setDraft(null) };
}
