"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import type { Envoi } from "@/lib/envois";
import { estEmail } from "@/lib/validation";

type Props = {
  envoi: Envoi | null;
  onFermer: () => void;
  /** Adresse corrigée (format vérifié) : enregistrée sur la fiche et utilisée pour renvoyer le message. */
  onCorriger: (adresse: string) => void;
};

/** Correction de l'adresse e-mail d'un message en échec, avant de le renvoyer. */
export default function FenetreCorrectionAdresse({ envoi, onFermer, onCorriger }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={envoi !== null} onFermer={onFermer} titreId={titreId}>
      {envoi && <Formulaire key={envoi.id} envoi={envoi} titreId={titreId} onFermer={onFermer} onCorriger={onCorriger} />}
    </Fenetre>
  );
}

function Formulaire({ envoi, titreId, onFermer, onCorriger }: Omit<Props, "envoi"> & { envoi: Envoi; titreId: string }) {
  const champId = useId();
  const [adresse, setAdresse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  function corriger(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!estEmail(adresse)) return setErreur("Saisissez une adresse e-mail valide (ex. : nom@exemple.fr).");
    onCorriger(adresse.trim());
  }

  return (
    <form onSubmit={corriger} noValidate>
      <h2 id={titreId}>Corriger l&apos;adresse de {envoi.destinataire}</h2>
      <p>
        Adresse actuelle : <strong>{envoi.adresse}</strong>
        {envoi.motifEchec && <> · {envoi.motifEchec}</>}
      </p>
      <Champ id={champId} label="Nouvelle adresse e-mail" requis>
        <input id={champId} type="email" autoComplete="off" placeholder="nom@exemple.fr" value={adresse}
          onChange={(evenement) => { setAdresse(evenement.target.value); setErreur(null); }} />
      </Champ>
      <p className="champ-aide">
        {envoi.beneficiaireId ? "L'adresse est aussi corrigée sur la fiche du bénéficiaire, pour les prochains envois." : "Ce destinataire n'a pas de fiche : seule l'adresse de ce message est corrigée."}
      </p>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>Annuler</button>
        <button type="submit" className="btn">Enregistrer et renvoyer</button>
      </div>
    </form>
  );
}
