"use client";

import { useId, useState, type FormEvent } from "react";
import RechercheBeneficiaire from "@/components/beneficiaires/RechercheBeneficiaire";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { listeBeneficiaires, nomComplet } from "@/lib/beneficiaires";

type Props = {
  ouvert: boolean;
  onFermer: () => void;
  onEnvoyer: (resume: string) => void;
};

/** Envoi d'une notification à un bénéficiaire (espace personnel, et e-mail en option). */
export default function FenetreNotification({ ouvert, onFermer, onEnvoyer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titreId={titreId} className="modal modal-large">
      <Formulaire titreId={titreId} onFermer={onFermer} onEnvoyer={onEnvoyer} />
    </Fenetre>
  );
}

function Formulaire({ titreId, onFermer, onEnvoyer }: Omit<Props, "ouvert"> & { titreId: string }) {
  const ids = { texte: useId(), email: useId() };
  const [destinataireId, setDestinataireId] = useState("");
  const [texte, setTexte] = useState("");
  const [email, setEmail] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const beneficiaire = listeBeneficiaires().find((beneficiaireDeLaListe) => beneficiaireDeLaListe.id === destinataireId);
    if (!beneficiaire) return setErreur("Choisissez le bénéficiaire.");
    if (!texte.trim()) return setErreur("Écrivez le texte de la notification.");
    const canaux = email ? "son espace personnel et e-mail" : "son espace personnel";
    // TODO : envoyer la notification via l'API (journal d'activité).
    onEnvoyer(`Notification envoyée à ${nomComplet(beneficiaire)} (${canaux}).`);
  }

  return (
    <form onSubmit={envoyer} noValidate>
      <h2 id={titreId}>Envoyer une notification</h2>
      <RechercheBeneficiaire selectionId={destinataireId} onChoisir={(id) => { setDestinataireId(id); setErreur(null); }} />
      <Champ id={ids.texte} label="Notification" requis>
        <textarea id={ids.texte} maxLength={200} placeholder="Ex. : n'oubliez pas votre rendez-vous de jeudi à 10 h."
          value={texte} onChange={(evenement) => { setTexte(evenement.target.value); setErreur(null); }} />
      </Champ>
      <p className="hint">Toujours affichée dans son espace personnel.</p>
      <div className="field-check">
        <input id={ids.email} type="checkbox" checked={email} onChange={(evenement) => setEmail(evenement.target.checked)} />
        <label htmlFor={ids.email}>Envoyer aussi par e-mail</label>
      </div>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="submit" className="btn">
          Envoyer la notification
        </button>
      </div>
    </form>
  );
}
