"use client";

import { useId, useState, type FormEvent } from "react";
import RechercheBeneficiaire from "@/components/beneficiaires/RechercheBeneficiaire";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { listeBeneficiaires, nomComplet } from "@/lib/beneficiaires";

export type Destinataire = { id: string; nom: string; dossier?: string };

type Props = {
  ouvert: boolean;
  /** Côté agent : choisir d'abord le bénéficiaire destinataire. */
  avecDestinataire?: boolean;
  onFermer: () => void;
  onCreer: (sujet: string, texte: string, destinataire?: Destinataire) => void;
};

/** Fenêtre « Nouvelle conversation » : (destinataire,) sujet et premier message. */
export default function FenetreNouvelleConversation({ ouvert, avecDestinataire = false, onFermer, onCreer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titreId={titreId} className={avecDestinataire ? "modal modal-large" : "modal"}>
      <Formulaire titreId={titreId} avecDestinataire={avecDestinataire} onFermer={onFermer} onCreer={onCreer} />
    </Fenetre>
  );
}

/** Formulaire remonté à chaque ouverture : il repart vide. */
function Formulaire({
  titreId,
  avecDestinataire,
  onFermer,
  onCreer,
}: Omit<Props, "ouvert"> & { titreId: string }) {
  const sujetId = useId();
  const texteId = useId();
  const [destinataireId, setDestinataireId] = useState("");
  const [sujet, setSujet] = useState("");
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  function creer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const beneficiaire = listeBeneficiaires().find((beneficiaireDeLaListe) => beneficiaireDeLaListe.id === destinataireId);
    if (avecDestinataire && !beneficiaire) {
      setErreur("Choisissez le bénéficiaire destinataire.");
      return;
    }
    if (!sujet.trim() || !texte.trim()) {
      setErreur("Indiquez un sujet et votre message.");
      return;
    }
    onCreer(
      sujet.trim(),
      texte.trim(),
      beneficiaire && { id: beneficiaire.id, nom: nomComplet(beneficiaire), dossier: beneficiaire.dossier },
    );
  }

  return (
    <form onSubmit={creer} noValidate>
      <h2 id={titreId}>Nouvelle conversation</h2>
      {avecDestinataire && (
        <RechercheBeneficiaire
          selectionId={destinataireId}
          onChoisir={(id) => {
            setDestinataireId(id);
            setErreur(null);
          }}
        />
      )}
      <Champ id={sujetId} label="Sujet" requis>
        <input id={sujetId} placeholder="Ex. : question sur le dossier" value={sujet}
          onChange={(evenement) => { setSujet(evenement.target.value); setErreur(null); }} />
      </Champ>
      <Champ id={texteId} label="Message" requis>
        <textarea id={texteId} placeholder="Écrivez votre message…" value={texte}
          onChange={(evenement) => { setTexte(evenement.target.value); setErreur(null); }} />
      </Champ>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="submit" className="btn">
          Envoyer
        </button>
      </div>
    </form>
  );
}
