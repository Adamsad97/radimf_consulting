"use client";

import { useEffect, useState } from "react";
import { cancelSession, countWorkshopSessions, fetchWorkshopSessions } from "@/app/actions/workshops";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useApiSearch } from "@/components/ui/useApiSearch";
import Vide from "@/components/ui/Vide";
import ParticipantsDialog from "@/components/workshops/ParticipantsDialog";
import SessionCard from "@/components/workshops/SessionCard";
import SessionDialog, { type Facilitator } from "@/components/workshops/SessionDialog";
import SessionSortButton from "@/components/workshops/SessionSortButton";
import { nombre } from "@/lib/texte";
import { isFull, SESSIONS_PER_PAGE, sessionTabs, type SessionFilters, type SessionTab, type StaffWorkshopSession } from "@/lib/workshops";

const initialFilters: SessionFilters = { tab: "upcoming", search: "", order: "oldest", page: 1 };

function SessionStatus({ session }: { session: StaffWorkshopSession }) {
  if (session.isCancelled) return <span className="pill pill-neutre">Annulée</span>;
  if (!session.isOpen) return <span className="pill pill-neutre">{session.isAttendanceOpen ? "Commencée ou terminée" : "Terminée"}</span>;
  return isFull(session) ? <span className="pill pill-a-faire">Complète</span> : <span className="pill">Places disponibles</span>;
}

/**
 * Sessions d'atelier. `facilitators` : agents que l'administrateur peut choisir pour programmer ou modifier une session.
 * Sans eux (espace agent) : seulement les sessions animées, avec leurs participants et leurs présences.
 */
export default function WorkshopManagement({ facilitators }: { facilitators?: Facilitator[] }) {
  const { filters, change, page, error, reload } = useApiSearch(fetchWorkshopSessions, initialFilters);
  const [counts, setCounts] = useState<Record<SessionTab, number> | null>(null);
  const [editedSession, setEditedSession] = useState<StaffWorkshopSession | "new" | null>(null);
  const [openedSession, setOpenedSession] = useState<StaffWorkshopSession | null>(null);
  const [cancelledSession, setCancelledSession] = useState<StaffWorkshopSession | null>(null);
  const feedback = useActionFeedback();

  // Relu avec la liste : une session programmée ou annulée change les nombres des onglets.
  useEffect(() => {
    let isOutdated = false;
    countWorkshopSessions().then((newCounts) => { if (!isOutdated) setCounts(newCounts); });
    return () => { isOutdated = true; };
  }, [page]);

  const openTab = (tab: SessionTab) => change({ tab, order: tab === "upcoming" ? "oldest" : "newest" });
  const peopleToInform = cancelledSession ? cancelledSession.registeredCount + cancelledSession.waitingCount : 0;

  return (
    <>
      {feedback.message}
      {facilitators && (
        <div className="booking-actions">
          <button type="button" className="btn" onClick={() => setEditedSession("new")}>+ Programmer une session</button>
        </div>
      )}

      <div className="onglets" role="tablist" aria-label="Sessions">
        {(Object.entries(sessionTabs) as [SessionTab, string][]).map(([tab, label]) => (
          <button key={tab} type="button" role="tab" aria-selected={filters.tab === tab}
            className={filters.tab === tab ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => openTab(tab)}>
            {label}{counts && ` (${counts[tab]})`}
          </button>
        ))}
      </div>
      <SessionSortButton order={filters.order} isUpcoming={filters.tab === "upcoming"} onChange={(order) => change({ order })} />

      {error && <Message type="alerte">{error}</Message>}
      {!page && !error && <Message type="info">Chargement des sessions…</Message>}
      {page && (page.sessions.length > 0 ? (
        <>
          <ul key={`${filters.tab}-${filters.order}-${filters.page}`} className="workshops liste-paginee">
            {page.sessions.map((session) => (
              <SessionCard key={session.id} session={session}>
                <SessionStatus session={session} />
                {!session.isCancelled && (
                  <button type="button" className="file-action" onClick={() => setOpenedSession(session)}>
                    {session.isAttendanceOpen ? "Présences" : "Participants"} ({session.registeredCount})
                  </button>
                )}
                {session.isOpen && facilitators && (
                  <>
                    <button type="button" className="file-action" onClick={() => setEditedSession(session)}>Modifier</button>
                    <button type="button" className="file-action file-action-danger" onClick={() => setCancelledSession(session)}>Annuler</button>
                  </>
                )}
              </SessionCard>
            ))}
          </ul>
          <Pagination page={filters.page} parPage={SESSIONS_PER_PAGE} total={page.totalCount} libelle="sessions"
            onPage={(newPage) => change({ page: newPage })} />
        </>
      ) : <Vide>Aucune session.</Vide>)}

      {facilitators && (
        <SessionDialog session={editedSession} facilitators={facilitators} onClose={() => setEditedSession(null)}
          onSaved={() => {
            feedback.showSuccess(editedSession === "new"
              ? "La session est programmée : les inscriptions sont ouvertes."
              : "La session a été modifiée. Les inscrits sont prévenus si la date, l'horaire ou le lieu a changé.");
            if (editedSession === "new") openTab("upcoming");
            else reload();
            setEditedSession(null);
          }} />
      )}
      <ParticipantsDialog session={openedSession} onChanged={reload} onClose={() => setOpenedSession(null)} />
      <FenetreConfirmation ouvert={cancelledSession !== null} titre="Annuler cette session ?" libelleConfirmer="Annuler la session" danger
        caseAConfirmer={cancelledSession ? `Je confirme l'annulation de la session « ${cancelledSession.title} »` : ""}
        onFermer={() => setCancelledSession(null)}
        onConfirmer={async () => {
          if (!cancelledSession) return;
          setCancelledSession(null);
          await feedback.run(() => cancelSession(cancelledSession.id), `La session « ${cancelledSession.title} » est annulée.`);
          reload();
        }}>
        <p>{peopleToInform > 0 ? `${nombre(peopleToInform, "personne inscrite ou en attente sera prévenue", "personnes inscrites ou en attente seront prévenues")}.` : "Personne n'est encore inscrit."}</p>
      </FenetreConfirmation>
    </>
  );
}
