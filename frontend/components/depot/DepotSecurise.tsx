"use client";

import { useState } from "react";
import ConfirmationEnvoi from "@/components/depot/ConfirmationEnvoi";
import DepotForm from "@/components/depot/DepotForm";
import VerificationCode from "@/components/depot/VerificationCode";
import LigneInfo from "@/components/ui/LigneInfo";
import type { LienDepot } from "@/lib/lien-depot";

const formatDateHeure = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  timeStyle: "short",
});

type Envoi = { noms: string[]; date: string };

/**
 * Parcours du lien d'envoi sécurisé : code de vérification, dépôt, confirmation.
 * Aucun envoi réel tant que le back-end n'est pas branché.
 */
export default function DepotSecurise({ lien }: { lien: LienDepot }) {
  const [codeValide, setCodeValide] = useState(false);
  const [envoi, setEnvoi] = useState<Envoi | null>(null);

  function surEnvoi(fichiers: File[]) {
    // TODO : envoyer les fichiers à l'API (rattachés au dossier, agent notifié).
    setEnvoi({ noms: fichiers.map((fichier) => fichier.name), date: formatDateHeure.format(new Date()) });
  }

  if (envoi) return <ConfirmationEnvoi noms={envoi.noms} date={envoi.date} />;

  return (
    <div className="booking">
      <LigneInfo label="Dossier">
        <strong>{lien.dossier}</strong>
      </LigneInfo>
      <LigneInfo label="Lien valable jusqu'au">
        <strong>{lien.expiration}</strong>
      </LigneInfo>

      {codeValide ? (
        <div className="code-step">
          <h2>Pièces demandées</h2>
          <ul className="pieces">
            {lien.piecesDemandees?.map((piece) => (
              <li key={piece}>{piece}</li>
            ))}
          </ul>
          <DepotForm onEnvoyer={surEnvoi} />
        </div>
      ) : (
        <VerificationCode destinataire={lien.destinataireCode} onValide={() => setCodeValide(true)} />
      )}
    </div>
  );
}
