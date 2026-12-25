"use client";

import { useState } from "react";
import { addAnnouncement, fetchAnnouncements, removeAnnouncement, updateAnnouncement } from "@/app/actions/announcements";
import AnnouncementDialog from "@/components/announcements/AnnouncementDialog";
import DateSortButton from "@/components/ui/DateSortButton";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useApiSearch } from "@/components/ui/useApiSearch";
import { useConfirmation } from "@/components/ui/useConfirmation";
import Vide from "@/components/ui/Vide";
import {
  announcementAudiences, announcementLevels, ANNOUNCEMENTS_PER_PAGE, announcementStatuses, getAnnouncementStatus,
  type Announcement, type AnnouncementDetails, type AnnouncementFilters,
} from "@/lib/announcements";
import { formatDay } from "@/lib/format-date-time";

const initialFilters: AnnouncementFilters = { search: "", order: "newest", page: 1 };
const statusClasses = { current: "pill", scheduled: "pill pill-a-faire", ended: "pill pill-neutre" };

/** Annonces : en cours, programmées et terminées ; créer, modifier, supprimer. */
export default function AnnouncementManagement() {
  const { filters, change, page, error, reload, reloadAfterRemoval } = useApiSearch(fetchAnnouncements, initialFilters);
  const [editedAnnouncement, setEditedAnnouncement] = useState<Announcement | "new" | null>(null);
  const feedback = useActionFeedback();
  const confirmation = useConfirmation();

  async function save(details: AnnouncementDetails): Promise<string | null> {
    if (!editedAnnouncement) return null;
    const isNew = editedAnnouncement === "new";
    const saveError = await (isNew ? addAnnouncement(details) : updateAnnouncement(editedAnnouncement.id, details));
    if (saveError) return saveError;
    feedback.showSuccess(isNew ? "L'annonce est publiée : elle s'affichera aux dates choisies." : "L'annonce a été modifiée.");
    setEditedAnnouncement(null);
    if (isNew) change({});
    else reload();
    return null;
  }

  const askToRemove = ({ id }: Announcement) => confirmation.demander({
    titre: "Supprimer cette annonce ?",
    texte: "Elle ne s'affichera plus sur le site.",
    libelleConfirmer: "Supprimer",
    caseAConfirmer: "Je confirme la suppression de cette annonce",
    danger: true,
    action: async () => {
      await feedback.run(() => removeAnnouncement(id), "L'annonce a été supprimée.");
      reloadAfterRemoval(page?.announcements.length ?? 0);
    },
  });

  return (
    <>
      {feedback.message}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setEditedAnnouncement("new")}>+ Nouvelle annonce</button>
      </div>
      <DateSortButton order={filters.order} onChange={(order) => change({ order })} />

      {error && <Message type="alerte">{error}</Message>}
      {!page && !error && <Message type="info">Chargement des annonces…</Message>}
      {page && (page.announcements.length > 0 ? (
        <ul key={`${filters.order}-${filters.page}`} className="demandes liste-paginee">
          {page.announcements.map((announcement) => {
            const { id, text, audience, level, firstDay, lastDay } = announcement;
            const status = getAnnouncementStatus(announcement);
            return (
              <li key={id} className={`demande announcement-row announcement-row-${level}`}>
                <span className="file-infos">
                  <span className="file-name">{text}</span>
                  <span className="file-meta">
                    {announcementAudiences[audience]} · {announcementLevels[level]} · du {formatDay(firstDay)} au {formatDay(lastDay)}
                  </span>
                </span>
                <span className={statusClasses[status]}>{announcementStatuses[status]}</span>
                <span className="piece-actions">
                  <button type="button" className="file-action" onClick={() => setEditedAnnouncement(announcement)}>Modifier</button>
                  <button type="button" className="file-action file-action-danger" disabled={feedback.isRunning} onClick={() => askToRemove(announcement)}>Supprimer</button>
                </span>
              </li>
            );
          })}
        </ul>
      ) : <Vide>Aucune annonce.</Vide>)}
      {page && (
        <Pagination page={filters.page} parPage={ANNOUNCEMENTS_PER_PAGE} total={page.totalCount} libelle="annonces" onPage={(newPage) => change({ page: newPage })} />
      )}

      <AnnouncementDialog announcement={editedAnnouncement} onClose={() => setEditedAnnouncement(null)} onSave={save} />
      {confirmation.fenetre}
    </>
  );
}
