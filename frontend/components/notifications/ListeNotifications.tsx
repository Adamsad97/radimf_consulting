"use client";

import Link from "next/link";
import { useState } from "react";
import Pictogramme from "@/components/icones/Pictogramme";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import Vide from "@/components/ui/Vide";
import { mesNotifications, type Notification } from "@/lib/notifications";
import { useListe } from "@/components/ui/useListe";

/**
 * Notifications : les non lues sont mises en évidence ;
 * un clic marque comme lue et ouvre la page concernée.
 */
export default function ListeNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>(mesNotifications);
  const nonLues = notifications.filter((notification) => !notification.lue).length;
  const liste = useListe(notifications, { parPage: 5, dateDe: (notification) => notification.dateHeure });

  function marquerLue(id: string) {
    // TODO : enregistrer la lecture via l'API.
    setNotifications((liste) => liste.map((notification) => (notification.id === id ? { ...notification, lue: true } : notification)));
  }

  function toutMarquerLu() {
    setNotifications((liste) => liste.map((notification) => ({ ...notification, lue: true })));
  }

  if (notifications.length === 0) return <Vide>Aucune notification pour le moment.</Vide>;

  return (
    <>
      <div className="notifications-entete">
        <span className="hint" role="status">
          {nonLues > 0
            ? `${nonLues} notification${nonLues > 1 ? "s" : ""} non lue${nonLues > 1 ? "s" : ""}`
            : "Toutes vos notifications sont lues."}
        </span>
        <BoutonTri {...liste.tri} />
        {nonLues > 0 && (
          <button type="button" className="btn btn-outline" onClick={toutMarquerLu}>
            Tout marquer comme lu
          </button>
        )}
      </div>

      <ul key={liste.cle} className="notifications liste-paginee">
        {liste.visibles.map((notification) => (
          <li key={notification.id}>
            <Link
              href={notification.lien}
              className={notification.lue ? "notification" : "notification notification-non-lue"}
              onClick={() => marquerLue(notification.id)}
            >
              <span className="notification-icone">
                <Pictogramme nom={notification.icone} className="icon" />
              </span>
              <span className="file-infos">
                <span className="notification-texte">
                  {!notification.lue && <span className="texte-masque">Non lue : </span>}
                  {notification.texte}
                </span>
                <span className="file-meta">{notification.dateHeure}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination {...liste.pagination} libelle="notifications" />
    </>
  );
}
