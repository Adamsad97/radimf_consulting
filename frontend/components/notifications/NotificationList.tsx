"use client";

import Link from "next/link";
import { fetchNotifications, markAllNotificationsAsRead, markNotificationAsRead } from "@/app/actions/notifications";
import Pictogramme from "@/components/icones/Pictogramme";
import BoutonTri from "@/components/ui/BoutonTri";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useApiSearch } from "@/components/ui/useApiSearch";
import Vide from "@/components/ui/Vide";
import { formatDateTime } from "@/lib/format-date-time";
import { NOTIFICATIONS_PER_PAGE, notificationIcons, type NotificationFilters } from "@/lib/notifications";
import { nombre } from "@/lib/texte";

const initialFilters: NotificationFilters = { search: "", order: "newest", page: 1 };

/** Notifications : les non lues sont mises en évidence ; un clic marque comme lue et ouvre la page concernée. */
export default function NotificationList() {
  const { filters, change, page, error, reload } = useApiSearch(fetchNotifications, initialFilters);
  const feedback = useActionFeedback();

  if (error) return <Message type="alerte">{error}</Message>;
  if (!page) return <Message type="info">Chargement de vos notifications…</Message>;
  if (page.totalCount === 0) return <Vide>Aucune notification pour le moment.</Vide>;
  const { notifications, totalCount, unreadCount } = page;

  return (
    <>
      {feedback.message}
      <div className="notifications-head">
        <span className="hint" role="status">
          {unreadCount > 0 ? nombre(unreadCount, "notification non lue", "notifications non lues") : "Toutes vos notifications sont lues."}
        </span>
        <BoutonTri ordre={filters.order === "oldest" ? "ancien" : "recent"} onChange={(order) => change({ order: order === "ancien" ? "oldest" : "newest" })} />
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline" disabled={feedback.isRunning}
            onClick={async () => { if (await feedback.run(markAllNotificationsAsRead, "Notifications marquées comme lues.")) reload(); }}>
            Tout marquer comme lu
          </button>
        )}
      </div>

      <ul key={`${filters.order}-${filters.page}`} className="notifications liste-paginee">
        {notifications.map(({ id, kind, text, path, readAt, createdAt }) => (
          <li key={id}>
            <Link href={path} className={readAt ? "notification" : "notification notification-unread"}
              onClick={() => { if (!readAt) void markNotificationAsRead(id).then(reload); }}>
              <span className="notification-icon">
                <Pictogramme nom={notificationIcons[kind]} className="icon" />
              </span>
              <span className="file-infos">
                <span className="notification-text">
                  {!readAt && <span className="texte-masque">Non lue : </span>}
                  {text}
                </span>
                <span className="file-meta">{formatDateTime(createdAt)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination page={filters.page} parPage={NOTIFICATIONS_PER_PAGE} total={totalCount} libelle="notifications" onPage={(newPage) => change({ page: newPage })} />
    </>
  );
}
