"use client";

import { useEffect, useId, useRef, useState } from "react";
import { extendSession, signOutAfterInactivity } from "@/app/actions/authentication";
import Fenetre from "@/components/ui/Fenetre";
import { INACTIVITY_LIMIT_IN_MILLISECONDS, WARNING_DURATION_IN_MILLISECONDS } from "@/lib/inactivity";

/** Dernière activité, partagée entre les onglets ouverts. */
const STORAGE_KEY = "radimf-last-activity";
/** Pendant l'activité, la session est prolongée côté serveur au plus une fois par minute. */
const EXTENSION_INTERVAL_IN_MILLISECONDS = 60 * 1000;
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

const recordActivity = () => localStorage.setItem(STORAGE_KEY, String(Date.now()));
const readLastActivity = () => Number(localStorage.getItem(STORAGE_KEY) ?? Date.now());

/**
 * Espaces du personnel : déconnexion après 30 minutes sans activité (tous onglets confondus),
 * avec un avertissement 2 minutes avant. Sans session (développement), rien ne se passe.
 */
export default function InactivityWatcher() {
  const titleId = useId();
  const [isWatching, setIsWatching] = useState(false);
  const [remainingTime, setRemainingTime] = useState<number | null>(null);
  const lastExtension = useRef(0);

  useEffect(() => {
    let isCancelled = false;
    extendSession().then((isSessionOpen) => {
      if (!isSessionOpen || isCancelled) return;
      recordActivity();
      lastExtension.current = Date.now();
      setIsWatching(true);
    });
    return () => { isCancelled = true; };
  }, []);

  useEffect(() => {
    if (!isWatching) return;
    ACTIVITY_EVENTS.forEach((eventName) => window.addEventListener(eventName, recordActivity, { passive: true }));
    // Une seule déconnexion : la relancer chaque seconde interromprait la précédente sur un serveur lent.
    function signOutOnce() {
      clearInterval(timer);
      signOutAfterInactivity();
    }
    const timer = setInterval(async () => {
      const idleTime = Date.now() - readLastActivity();
      if (idleTime >= INACTIVITY_LIMIT_IN_MILLISECONDS) return signOutOnce();
      setRemainingTime(idleTime >= INACTIVITY_LIMIT_IN_MILLISECONDS - WARNING_DURATION_IN_MILLISECONDS ? INACTIVITY_LIMIT_IN_MILLISECONDS - idleTime : null);
      if (readLastActivity() > lastExtension.current && Date.now() - lastExtension.current >= EXTENSION_INTERVAL_IN_MILLISECONDS) {
        lastExtension.current = Date.now();
        if (!(await extendSession())) signOutOnce();
      }
    }, 1000);
    return () => {
      clearInterval(timer);
      ACTIVITY_EVENTS.forEach((eventName) => window.removeEventListener(eventName, recordActivity));
    };
  }, [isWatching]);

  const remainingSeconds = Math.ceil((remainingTime ?? 0) / 1000);
  return (
    <Fenetre ouvert={remainingTime !== null} onFermer={recordActivity} titreId={titleId}>
      <h2 id={titleId}>Toujours là ?</h2>
      <p role="timer">
        Sans activité, vous serez déconnecté dans <strong>{Math.floor(remainingSeconds / 60)} min {String(remainingSeconds % 60).padStart(2, "0")} s</strong>, pour protéger les dossiers.
      </p>
      <div className="booking-actions">
        <button type="button" className="btn" onClick={recordActivity}>Rester connecté</button>
        <button type="button" className="btn btn-outline" onClick={() => signOutAfterInactivity()}>Se déconnecter</button>
      </div>
    </Fenetre>
  );
}
