import type { Transfer } from "@/lib/case-files";
import { formatDate } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";

/** Notes laissées par les agents précédents : affichées en tête du dossier repris. */
export default function TransferNotes({ transfers }: { transfers: Transfer[] }) {
  if (transfers.length === 0) return null;
  return (
    <section className="transfer-notes" aria-label="Notes de transmission">
      {transfers.map(({ id, author, previousAgent, newAgent, note, transferredAt }) => (
        <div key={id} className="note">
          <p className="transfer-note-header">
            Dossier transmis par <strong>{getFullName(author)}</strong>{author.id !== previousAgent.id && ` (pour ${getFullName(previousAgent)})`} à{" "}
            <strong>{getFullName(newAgent)}</strong>, le {formatDate(transferredAt)}
          </p>
          <p className="transfer-note-text">{note}</p>
        </div>
      ))}
    </section>
  );
}
