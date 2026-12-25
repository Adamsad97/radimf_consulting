"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import AnnouncementBanner from "@/components/announcements/AnnouncementBanner";
import type { Announcement } from "@/lib/announcements";

type Props = { publicAnnouncements: Announcement[]; /** Celles de la personne connectée, montrées seulement dans son espace. */ ownAnnouncements: Announcement[] };

/** Annonces de la page affichée, sous l'en-tête ; chacune peut être fermée pour la visite. */
export default function AnnouncementBanners({ publicAnnouncements, ownAnnouncements }: Props) {
  const isInSpace = usePathname().startsWith("/espace-");
  const [closedIds, setClosedIds] = useState<string[]>([]);
  const announcements = (isInSpace ? ownAnnouncements : publicAnnouncements).filter(({ id }) => !closedIds.includes(id));
  if (announcements.length === 0) return null;
  return (
    <aside className="announcements" aria-label="Annonces">
      {announcements.map((announcement) => (
        <AnnouncementBanner key={announcement.id} announcement={announcement} onClose={() => setClosedIds([...closedIds, announcement.id])} />
      ))}
    </aside>
  );
}
