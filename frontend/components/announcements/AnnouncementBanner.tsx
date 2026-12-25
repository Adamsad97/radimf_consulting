import Link from "next/link";
import IconeChevron from "@/components/icones/IconeChevron";
import IconeCroix from "@/components/icones/IconeCroix";
import Pictogramme from "@/components/icones/Pictogramme";
import type { AnnouncementDetails } from "@/lib/announcements";

/** Une annonce en bandeau : icône selon le niveau, texte, lien facultatif, bouton pour la fermer. */
export default function AnnouncementBanner({ announcement, onClose }: { announcement: AnnouncementDetails; onClose?: () => void }) {
  const { text, level, linkPath, linkLabel } = announcement;
  return (
    <div className={`announcement announcement-${level}`} role={level === "important" ? "alert" : "status"}>
      <div className="announcement-content">
        <Pictogramme nom={level === "important" ? "alerte" : "message"} className="announcement-icon" />
        <p className="announcement-text">
          {text}
          {linkPath && <> <Link href={linkPath} className="announcement-link">{linkLabel}<IconeChevron sens="droite" className="icon icon-apres" /></Link></>}
        </p>
        {onClose && (
          <button type="button" className="announcement-close" onClick={onClose} aria-label="Fermer l'annonce" title="Fermer l'annonce">
            <IconeCroix />
          </button>
        )}
      </div>
    </div>
  );
}
