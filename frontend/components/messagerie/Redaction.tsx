"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import DocumentPreview from "@/components/documents/DocumentPreview";
import PieceJointeChoisie from "@/components/messagerie/PieceJointeChoisie";
import Message from "@/components/ui/Message";
import { ACCEPT_FICHIERS, erreurFichier, messageRefus, versDocumentLocal, type DocumentLocal } from "@/lib/fichiers";
import IconeTrombone from "@/components/icones/IconeTrombone";

type Props = {
  onEnvoyer: (texte: string, pieceJointe?: File) => void;
  /**
   * « libre » (agents) : pièce jointe téléchargeable par le destinataire.
   * « confidentielle » (bénéficiaires) : le document est vérifié avant l'envoi,
   * rattaché au dossier et n'est plus consultable ensuite (même circuit que
   * « Déposer une pièce »).
   */
  pieceJointe: "libre" | "confidentielle";
};

/** Zone de rédaction d'un message, avec pièce jointe (Ctrl + Entrée pour envoyer). */
export default function Redaction({ onEnvoyer, pieceJointe }: Props) {
  const id = useId();
  const fichierRef = useRef<HTMLInputElement>(null);
  const [texte, setTexte] = useState("");
  const [document, setDocument] = useState<DocumentLocal | null>(null);
  const [verifie, setVerifie] = useState(false);
  const [apercu, setApercu] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const confidentielle = pieceJointe === "confidentielle";

  // Libère l'adresse locale de l'aperçu en quittant la conversation.
  const documentRef = useRef(document);
  useEffect(() => {
    documentRef.current = document;
  }, [document]);
  useEffect(() => () => { if (documentRef.current) URL.revokeObjectURL(documentRef.current.url); }, []);

  function changerDocument(fichier: File | null) {
    if (document) URL.revokeObjectURL(document.url);
    setDocument(fichier ? versDocumentLocal(fichier) : null);
    setVerifie(false);
    setErreur(null);
  }

  function envoyer(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!texte.trim() && !document) return setErreur("Écrivez votre message avant de l’envoyer.");
    if (document && confidentielle && !verifie) {
      return setErreur("Vérifiez votre document avec le bouton « Voir », puis cochez la case de confirmation.");
    }
    onEnvoyer(texte.trim(), document?.fichier);
    setTexte("");
    changerDocument(null);
  }

  function surTouche(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) envoyer();
  }

  return (
    <form className="redaction" onSubmit={envoyer} noValidate>
      <label htmlFor={id} className="texte-masque">Votre message</label>
      <textarea id={id} placeholder="Écrivez votre message…" value={texte} onKeyDown={surTouche}
        onChange={(evenement) => { setTexte(evenement.target.value); setErreur(null); }} />
      {document && (
        <PieceJointeChoisie document={document} confidentiel={confidentielle} verifie={verifie}
          onVerifie={(estVerifie) => { setVerifie(estVerifie); setErreur(null); }} onVoir={() => setApercu(true)}
          onRetirer={() => changerDocument(null)} />
      )}
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="redaction-bas">
        <input ref={fichierRef} type="file" className="texte-masque" tabIndex={-1} aria-hidden="true" accept={ACCEPT_FICHIERS}
          onChange={(evenement) => {
            const fichier = evenement.target.files?.[0] ?? null;
            const refus = fichier ? erreurFichier(fichier) : null;
            if (refus) setErreur(messageRefus([refus]));
            else changerDocument(fichier);
            evenement.target.value = "";
          }} />
        <button type="button" className="file-action" onClick={() => fichierRef.current?.click()}>
          <IconeTrombone />
          Joindre un document
        </button>
        <button type="submit" className="btn">
          Envoyer
        </button>
      </div>
      {confidentielle && (
        <p className="hint redaction-aide">
          Le document sera rattaché à votre dossier et vérifié par RADIMF. Une fois envoyé, vous ne
          pourrez plus l&apos;ouvrir.
        </p>
      )}
      <DocumentPreview document={apercu ? document : null} onClose={() => setApercu(false)} />
    </form>
  );
}
