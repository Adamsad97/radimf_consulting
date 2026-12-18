"use client";

import { useEffect, useId, useRef, useState } from "react";
import { deconnecterInactif, prolongerSession } from "@/app/actions/auth";
import Fenetre from "@/components/ui/Fenetre";
import { AVERTISSEMENT_MS, INACTIVITE_MAX_MS } from "@/lib/inactivite";

/** Dernière activité, partagée entre les onglets ouverts. */
const CLE = "radimf-derniere-activite";
/** Pendant l'activité, la session est prolongée côté serveur au plus une fois par minute. */
const PROLONGATION_MS = 60 * 1000;
const EVENEMENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

const noterActivite = () => localStorage.setItem(CLE, String(Date.now()));
const derniereActivite = () => Number(localStorage.getItem(CLE) ?? Date.now());

/**
 * Espaces du personnel : déconnexion après 30 minutes sans activité (tous onglets confondus),
 * avec un avertissement 2 minutes avant. Sans session (développement), rien ne se passe.
 */
export default function VeilleInactivite() {
  const titreId = useId();
  const [surveillance, setSurveillance] = useState(false);
  const [restant, setRestant] = useState<number | null>(null);
  const derniereProlongation = useRef(0);

  useEffect(() => {
    let annule = false;
    prolongerSession().then((sessionOuverte) => {
      if (!sessionOuverte || annule) return;
      noterActivite();
      derniereProlongation.current = Date.now();
      setSurveillance(true);
    });
    return () => { annule = true; };
  }, []);

  useEffect(() => {
    if (!surveillance) return;
    EVENEMENTS.forEach((evenement) => window.addEventListener(evenement, noterActivite, { passive: true }));
    // Une seule déconnexion : la relancer chaque seconde interromprait la précédente sur un serveur lent.
    function deconnecter() {
      clearInterval(minuterie);
      deconnecterInactif();
    }
    const minuterie = setInterval(async () => {
      const inactivite = Date.now() - derniereActivite();
      if (inactivite >= INACTIVITE_MAX_MS) return deconnecter();
      setRestant(inactivite >= INACTIVITE_MAX_MS - AVERTISSEMENT_MS ? INACTIVITE_MAX_MS - inactivite : null);
      if (derniereActivite() > derniereProlongation.current && Date.now() - derniereProlongation.current >= PROLONGATION_MS) {
        derniereProlongation.current = Date.now();
        if (!(await prolongerSession())) deconnecter();
      }
    }, 1000);
    return () => {
      clearInterval(minuterie);
      EVENEMENTS.forEach((evenement) => window.removeEventListener(evenement, noterActivite));
    };
  }, [surveillance]);

  const secondes = Math.ceil((restant ?? 0) / 1000);
  return (
    <Fenetre ouvert={restant !== null} onFermer={noterActivite} titreId={titreId}>
      <h2 id={titreId}>Toujours là ?</h2>
      <p role="timer">
        Sans activité, vous serez déconnecté dans <strong>{Math.floor(secondes / 60)} min {String(secondes % 60).padStart(2, "0")} s</strong>, pour protéger les dossiers.
      </p>
      <div className="booking-actions">
        <button type="button" className="btn" onClick={noterActivite}>Rester connecté</button>
        <button type="button" className="btn btn-outline" onClick={() => deconnecterInactif()}>Se déconnecter</button>
      </div>
    </Fenetre>
  );
}
