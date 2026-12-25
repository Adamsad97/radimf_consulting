import type { Conversation } from "@/lib/conversations";
import { getFullName } from "@/lib/person";

/** « Aminata Koné · Dossier RAD-2026-0142 ». */
export default function ConversationDetails({ conversation: { beneficiary, caseFile } }: { conversation: Pick<Conversation, "beneficiary" | "caseFile"> }) {
  if (!beneficiary && !caseFile) return null;
  return (
    <span className="conversation-details">
      {[beneficiary && getFullName(beneficiary), caseFile && `Dossier ${caseFile.reference}`].filter(Boolean).join(" · ")}
    </span>
  );
}
