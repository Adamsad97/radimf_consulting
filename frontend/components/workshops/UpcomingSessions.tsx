"use client";

import { useState } from "react";
import { fetchUpcomingSessions } from "@/app/actions/workshops";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useApiSearch } from "@/components/ui/useApiSearch";
import Vide from "@/components/ui/Vide";
import RegistrationDialog from "@/components/workshops/RegistrationDialog";
import SessionCard from "@/components/workshops/SessionCard";
import SessionSortButton from "@/components/workshops/SessionSortButton";
import { isFull, SESSIONS_PER_PAGE, type UpcomingSessionFilters, type WorkshopSession } from "@/lib/workshops";

const initialFilters: UpcomingSessionFilters = { search: "", order: "oldest", page: 1 };

/** Prochaines sessions sur la page publique ; inscription sans compte. */
export default function UpcomingSessions() {
  const { filters, change, page, error, reload } = useApiSearch(fetchUpcomingSessions, initialFilters);
  const [chosenSession, setChosenSession] = useState<WorkshopSession | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  if (error) return <Message type="alerte">{error}</Message>;
  if (!page) return <Message type="info">Chargement des sessions…</Message>;
  return (
    <>
      {confirmation && <Message type="succes">{confirmation}</Message>}
      <SessionSortButton order={filters.order} onChange={(order) => change({ order })} />
      {page.sessions.length > 0 ? (
        <ul key={`${filters.order}-${filters.page}`} className="workshops liste-paginee">
          {page.sessions.map((session) => (
            <SessionCard key={session.id} session={session}>
              {session.isOpen
                ? <button type="button" className="btn" onClick={() => setChosenSession(session)}>{isFull(session) ? "Liste d'attente" : "S'inscrire"}</button>
                : <span className="pill pill-neutre">Inscriptions closes</span>}
            </SessionCard>
          ))}
        </ul>
      ) : (
        <Vide>Aucune session programmée pour le moment.</Vide>
      )}
      <Pagination page={filters.page} parPage={SESSIONS_PER_PAGE} total={page.totalCount} libelle="sessions" onPage={(newPage) => change({ page: newPage })} />
      <RegistrationDialog session={chosenSession} onClose={() => setChosenSession(null)}
        onRegistered={(message) => { setConfirmation(message); setChosenSession(null); reload(); }} />
    </>
  );
}
