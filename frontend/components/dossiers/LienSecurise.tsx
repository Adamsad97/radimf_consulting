"use client";

import { useId, useState } from "react";
import Message from "@/components/ui/Message";
import { lireDelais } from "@/lib/delais";

import { formatDateLongue } from "@/lib/dates";
/** Durée de validité d'un lien d'envoi sécurisé (réglée par l'administrateur). */
const VALIDITE_JOURS = lireDelais().lienJours;

/**
 * Lien d'envoi sécurisé pour un bénéficiaire sans compte :
 * générer, copier, révoquer. Le lien est à usage unique.
 */
export default function LienSecurise() {
  const champId = useId();
  const [lien, setLien] = useState<{ url: string; expire: string } | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function generer() {
    // TODO : l'API crée un jeton unique lié au dossier et envoie le code de vérification.
    const expire = new Date();
    expire.setDate(expire.getDate() + VALIDITE_JOURS);
    setLien({ url: `${window.location.origin}/depot/DEMO-2026`, expire: formatDateLongue.format(expire) });
    setInfo(null);
  }

  async function copier() {
    if (!lien) return;
    await navigator.clipboard?.writeText(lien.url).catch(() => undefined);
    setInfo("Lien copié : vous pouvez le transmettre par e-mail.");
  }

  if (!lien) {
    return (
      <button type="button" className="btn btn-outline" onClick={generer}>
        Générer un lien d&apos;envoi sécurisé
      </button>
    );
  }

  return (
    <div className="lien-securise">
      <label htmlFor={champId} className="recherche-label">
        Lien d&apos;envoi sécurisé · valable jusqu&apos;au {lien.expire} · un seul envoi
      </label>
      <input id={champId} className="recherche-champ" readOnly value={lien.url} onFocus={(evenement) => evenement.target.select()} />
      {info && <Message type="info">{info}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={copier}>
          Copier le lien
        </button>
        <button
          type="button"
          className="btn btn-outline-danger"
          onClick={() => {
            // TODO : révoquer le jeton via l'API.
            setLien(null);
            setInfo(null);
          }}
        >
          Révoquer le lien
        </button>
      </div>
    </div>
  );
}
