import type { ReactNode } from "react";
import type { CaseFileEntry } from "@/lib/case-files";
import { formatDate } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";

/** Observations internes ou avis : date, auteur (« Vous » pour la personne connectée) et texte. */
export default function EntryList({ entries, viewerId, label }: { entries: CaseFileEntry[]; viewerId: string; label?: ReactNode }) {
  return (
    <ul className="observations">
      {entries.map(({ id, author, text, createdAt }) => (
        <li key={id} className="note observation">
          <span className="observation-date">
            {formatDate(createdAt)} · {author.id === viewerId ? "Vous" : getFullName(author)} {label}
          </span>
          {text}
        </li>
      ))}
    </ul>
  );
}
